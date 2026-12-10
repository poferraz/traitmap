import type {
  AssessmentMode,
  DetectedPattern,
  NormTable,
  ProfileResult,
  ScoredNode,
  TgaModel,
} from '../types/tga';

/**
 * Interpolates an empirical percentile [0, 99.9] from a 101-point ECDF quantile table (p0..p100).
 */
export function interpolatePercentile(value: number, norm: NormTable): number {
  const qs = norm.quantiles;
  if (qs.length < 2) return 50;
  if (value <= qs[0]) return 0;
  if (value >= qs[qs.length - 1]) return 99.9;

  for (let i = 0; i < qs.length - 1; i++) {
    const lo = qs[i];
    const hi = qs[i + 1];
    if (value >= lo && value <= hi) {
      if (hi === lo) return i;
      const frac = (value - lo) / (hi - lo);
      return Math.min(99.9, Math.max(0, Math.round((i + frac) * 10) / 10));
    }
  }
  return 50;
}

/**
 * Computes deterministic EGAnet::net.scores() (simple structure) across all 3 hierarchical tiers.
 *
 * - Raw user answers are 1..5 Likert values before reverse-scoring.
 * - Items marked `reverse === true` are inverted (`6 - raw`) to match the empirical alignment
 *   in `level-1_ipip_items_final.csv`.
 * - Each tier standardizes inputs using the exact N = 149,337 population mean and sample SD (ddof = 1),
 *   multiplies by the aligned simple loadings, and maps to empirical percentiles.
 */
export function scoreAssessment(
  rawAnswers: Record<string, number>,
  mode: AssessmentMode,
  model: TgaModel
): ProfileResult {
  const itemById = new Map(model.items.map((item) => [item.id, item]));
  const useFullBaseline = mode === 'full';

  // 1. Level 1: 28 Facets
  const facets: Record<string, ScoredNode> = {};
  const facetZForLevel2: Record<string, number> = {};

  for (const facet of model.facets) {
    const targetIds = mode === 'short' ? facet.shortItemIds : facet.itemIds;
    const allAnswered = facet.itemIds.every((id) => isValidLikert(rawAnswers[id]));
    const useIds = allAnswered ? facet.itemIds : targetIds;
    const norm = allAnswered ? facet.fullNorm : facet.shortNorm;

    let rawSum = 0;
    let answeredCount = 0;

    for (const itemId of useIds) {
      const val = rawAnswers[itemId];
      if (!isValidLikert(val)) continue;
      const item = itemById.get(itemId);
      if (!item) continue;
      answeredCount += 1;
      // item.firstLoading already carries the negative sign for reverse-keyed items
      const zItem = (val - item.popMean) / item.popSd;
      rawSum += zItem * item.firstLoading;
    }

    // If partially answered, scale proportionally by answered item weight share to avoid harsh zeroing
    let rawScore = rawSum;
    if (answeredCount > 0 && answeredCount < useIds.length) {
      const totalAbsLoad = useIds.reduce((acc, id) => acc + Math.abs(itemById.get(id)?.firstLoading ?? 0), 0);
      const answeredAbsLoad = useIds.reduce((acc, id) => {
        if (!isValidLikert(rawAnswers[id])) return acc;
        return acc + Math.abs(itemById.get(id)?.firstLoading ?? 0);
      }, 0);
      if (answeredAbsLoad > 0) {
        rawScore = rawSum * (totalAbsLoad / answeredAbsLoad);
      }
    }

    const zScore = norm.sd > 0 ? (rawScore - norm.mean) / norm.sd : 0;
    const percentile = answeredCount === 0 ? 50 : interpolatePercentile(rawScore, norm);
    const precision: 'quick' | 'full' = allAnswered ? 'full' : 'quick';

    facets[facet.id] = {
      id: facet.id,
      name: facet.name,
      rawScore,
      zScore,
      percentile,
      precision,
      answeredCount,
      totalCount: useIds.length,
    };

    // Level 2 standardizes L1 scores using the active baseline's mean & SD
    const baseNorm = useFullBaseline && allAnswered ? facet.fullNorm : facet.shortNorm;
    facetZForLevel2[facet.id] = baseNorm.sd > 0 ? (rawScore - baseNorm.mean) / baseNorm.sd : 0;
  }

  // 2. Level 2: 6 Traits
  const traits: Record<string, ScoredNode> = {};
  const traitZForLevel3: Record<string, number> = {};

  for (const trait of model.traits) {
    const childFacets = trait.facetIds.map((id) => model.facets.find((f) => f.id === id)!).filter(Boolean);
    const allFacetsFull = childFacets.every((f) => facets[f.id]?.precision === 'full');
    const norm = useFullBaseline && allFacetsFull ? trait.fullNorm : trait.shortNorm;

    let rawScore = 0;
    let answeredCount = 0;
    let totalCount = 0;

    for (const f of childFacets) {
      const fNode = facets[f.id];
      answeredCount += fNode.answeredCount;
      totalCount += fNode.totalCount;
      const fNorm = useFullBaseline && allFacetsFull ? f.fullNorm : f.shortNorm;
      const fz = fNorm.sd > 0 ? (fNode.rawScore - fNorm.mean) / fNorm.sd : 0;
      rawScore += fz * f.secondLoading;
    }

    const zScore = norm.sd > 0 ? (rawScore - norm.mean) / norm.sd : 0;
    const percentile = answeredCount === 0 ? 50 : interpolatePercentile(rawScore, norm);

    traits[trait.id] = {
      id: trait.id,
      name: trait.name,
      rawScore,
      zScore,
      percentile,
      precision: allFacetsFull ? 'full' : 'quick',
      answeredCount,
      totalCount,
    };

    traitZForLevel3[trait.id] = zScore;
  }

  // 3. Level 3: 3 Meta-Traits
  const metaTraits: Record<string, ScoredNode> = {};

  for (const meta of model.metaTraits) {
    const childTraits = meta.traitIds.map((id) => model.traits.find((t) => t.id === id)!).filter(Boolean);
    const allTraitsFull = childTraits.every((t) => traits[t.id]?.precision === 'full');
    const norm = useFullBaseline && allTraitsFull ? meta.fullNorm : meta.shortNorm;

    let rawScore = 0;
    let answeredCount = 0;
    let totalCount = 0;

    for (const t of childTraits) {
      const tNode = traits[t.id];
      answeredCount += tNode.answeredCount;
      totalCount += tNode.totalCount;
      const tNorm = useFullBaseline && allTraitsFull ? t.fullNorm : t.shortNorm;
      const tz = tNorm.sd > 0 ? (tNode.rawScore - tNorm.mean) / tNorm.sd : 0;
      rawScore += tz * t.thirdLoading;
    }

    const zScore = norm.sd > 0 ? (rawScore - norm.mean) / norm.sd : 0;
    const percentile = answeredCount === 0 ? 50 : interpolatePercentile(rawScore, norm);

    metaTraits[meta.id] = {
      id: meta.id,
      name: meta.name,
      rawScore,
      zScore,
      percentile,
      precision: allTraitsFull ? 'full' : 'quick',
      answeredCount,
      totalCount,
    };
  }

  const targetItemIds =
    mode === 'short'
      ? model.items.filter((i) => i.isShortForm).map((i) => i.id)
      : model.items.map((i) => i.id);
  const answeredTargetCount = targetItemIds.filter((id) => isValidLikert(rawAnswers[id])).length;

  const partialResult: ProfileResult = {
    mode,
    answeredCount: answeredTargetCount,
    totalTargetCount: targetItemIds.length,
    isComplete: answeredTargetCount === targetItemIds.length,
    facets,
    traits,
    metaTraits,
    patterns: [],
  };

  partialResult.patterns = detectPatterns(partialResult, model);
  return partialResult;
}

/**
 * Deterministically identifies Personal Synergies and Distinctive Tensions by overlaying
 * the individual's percentiles onto the empirical population partial-correlation edges.
 */
export function detectPatterns(profile: ProfileResult, model: TgaModel): DetectedPattern[] {
  const patterns: DetectedPattern[] = [];

  for (const edge of model.edges.facets) {
    const a = profile.facets[edge.source];
    const b = profile.facets[edge.target];
    if (!a || !b) continue;
    const absW = Math.abs(edge.weight);
    if (absW < 0.09) continue;

    const pA = a.percentile;
    const pB = b.percentile;
    const diff = Math.abs(pA - pB);

    if (edge.weight > 0) {
      // Positive population edge: both high or both low => Synergy; opposing => Tension
      if ((pA >= 68 && pB >= 68) || (pA <= 32 && pB <= 32)) {
        const extremeness = (Math.abs(pA - 50) + Math.abs(pB - 50)) / 100;
        const dir = pA >= 68 ? 'high' : 'low';
        patterns.push({
          id: `syn_${edge.source}_${edge.target}`,
          kind: 'synergy',
          tier: 'facet',
          sourceId: a.id,
          sourceName: a.name,
          sourcePercentile: pA,
          targetId: b.id,
          targetName: b.name,
          targetPercentile: pB,
          edgeWeight: edge.weight,
          strength: Math.round(absW * extremeness * 1000) / 1000,
          explanation: `Both ${a.name} (${formatOrdinal(pA)} pct) and ${b.name} (${formatOrdinal(pB)} pct) move together in the ${dir} direction, echoing a positive population link (r = +${edge.weight.toFixed(2)}).`,
        });
      } else if (diff >= 35) {
        patterns.push({
          id: `ten_pos_${edge.source}_${edge.target}`,
          kind: 'tension',
          tier: 'facet',
          sourceId: a.id,
          sourceName: a.name,
          sourcePercentile: pA,
          targetId: b.id,
          targetName: b.name,
          targetPercentile: pB,
          edgeWeight: edge.weight,
          strength: Math.round(absW * (diff / 100) * 1000) / 1000,
          explanation: `In the population, ${a.name} and ${b.name} typically rise together (r = +${edge.weight.toFixed(2)}), yet yours diverge sharply (${formatOrdinal(pA)} vs. ${formatOrdinal(pB)} pct).`,
        });
      }
    } else {
      // Negative population edge: both high or both low => Distinctive Tension; opposite => Synergy
      if ((pA >= 65 && pB >= 65) || (pA <= 35 && pB <= 35)) {
        const extremeness = (Math.abs(pA - 50) + Math.abs(pB - 50)) / 100;
        const dir = pA >= 65 ? 'high' : 'low';
        patterns.push({
          id: `ten_neg_${edge.source}_${edge.target}`,
          kind: 'tension',
          tier: 'facet',
          sourceId: a.id,
          sourceName: a.name,
          sourcePercentile: pA,
          targetId: b.id,
          targetName: b.name,
          targetPercentile: pB,
          edgeWeight: edge.weight,
          strength: Math.round(absW * extremeness * 1000) / 1000,
          explanation: `${a.name} and ${b.name} usually pull against each other (r = ${edge.weight.toFixed(2)}), yet you score ${dir} on both (${formatOrdinal(pA)} and ${formatOrdinal(pB)} pct).`,
        });
      } else if (diff >= 42) {
        patterns.push({
          id: `syn_neg_${edge.source}_${edge.target}`,
          kind: 'synergy',
          tier: 'facet',
          sourceId: a.id,
          sourceName: a.name,
          sourcePercentile: pA,
          targetId: b.id,
          targetName: b.name,
          targetPercentile: pB,
          edgeWeight: edge.weight,
          strength: Math.round(absW * (diff / 100) * 1000) / 1000,
          explanation: `${a.name} (${formatOrdinal(pA)} pct) and ${b.name} (${formatOrdinal(pB)} pct) express a crisp contrast along their inverse population axis (r = ${edge.weight.toFixed(2)}).`,
        });
      }
    }
  }

  return patterns.sort((x, y) => y.strength - x.strength).slice(0, 16);
}

function isValidLikert(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 1 && value <= 5;
}

export function formatOrdinal(n: number): string {
  const rounded = Math.round(n);
  const mod100 = rounded % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${rounded}th`;
  switch (rounded % 10) {
    case 1:
      return `${rounded}st`;
    case 2:
      return `${rounded}nd`;
    case 3:
      return `${rounded}rd`;
    default:
      return `${rounded}th`;
  }
}
