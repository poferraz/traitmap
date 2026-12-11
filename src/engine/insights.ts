import { getConstructLabel } from '../data/labels';
import { formatOrdinal } from './scoring';
import type { DetectedPattern, ProfileResult, TgaModel } from '../types/tga';

export interface PercentileStanding {
  bandLabel: 'Very High' | 'High' | 'Balanced' | 'Moderate-Low' | 'Low';
  percentileText: string;
  populationAnchor: string;
}

export function formatPercentileStanding(percentile: number, sampleSize = 149337): PercentileStanding {
  const pct = Math.max(0, Math.min(100, Math.round(percentile)));
  let bandLabel: PercentileStanding['bandLabel'] = 'Balanced';
  if (pct >= 80) bandLabel = 'Very High';
  else if (pct >= 63) bandLabel = 'High';
  else if (pct <= 20) bandLabel = 'Low';
  else if (pct <= 37) bandLabel = 'Moderate-Low';

  const ord = formatOrdinal(pct);
  return {
    bandLabel,
    percentileText: `${ord} percentile`,
    populationAnchor: `Higher than ${pct}% of the ${sampleSize.toLocaleString()}-person TGA reference sample.`,
  };
}

export function describeConstructStanding(
  id: string,
  academicName: string,
  percentile: number,
  plainSummary: string,
  highPole: string,
  lowPole: string
): string {
  const label = getConstructLabel(id, academicName);
  const standing = formatPercentileStanding(percentile);

  if (percentile >= 63) {
    return `${standing.populationAnchor} At the ${standing.percentileText}, your ${label.consumerName} tilts toward the higher end: ${lowercaseFirst(highPole)}. (${plainSummary})`;
  }
  if (percentile <= 37) {
    return `${standing.populationAnchor} At the ${standing.percentileText}, your ${label.consumerName} tilts toward the quieter end: ${lowercaseFirst(lowPole)}. (${plainSummary})`;
  }
  return `${standing.populationAnchor} Sitting near the middle (${standing.percentileText}), you move flexibly between ${lowercaseFirst(lowPole)} and ${lowercaseFirst(highPole)} depending on context.`;
}

export function formatPatternInsight(pattern: DetectedPattern): {
  title: string;
  badgeText: string;
  relationTag: 'Concordant' | 'Antagonistic';
  rFormatted: string;
  summary: string;
} {
  const src = getConstructLabel(pattern.sourceId, pattern.sourceName);
  const tgt = getConstructLabel(pattern.targetId, pattern.targetName);
  const isPositive = pattern.edgeWeight >= 0;
  const rFormatted = isPositive
    ? `r = +${pattern.edgeWeight.toFixed(2)}`
    : `r = −${Math.abs(pattern.edgeWeight).toFixed(2)}`;
  const srcOrd = formatOrdinal(pattern.sourcePercentile);
  const tgtOrd = formatOrdinal(pattern.targetPercentile);

  if (pattern.kind === 'synergy') {
    const summary = isPositive
      ? `${src.consumerName} (${srcOrd}) and ${tgt.consumerName} (${tgtOrd}) reinforce each other cleanly along their typical population pairing.`
      : `${src.consumerName} (${srcOrd}) and ${tgt.consumerName} (${tgtOrd}) sit cleanly on opposite sides of their inverse population link, reducing internal friction.`;
    return {
      title: `${src.consumerName} ↔ ${tgt.consumerName}`,
      badgeText: `${src.academicName} · ${tgt.academicName}`,
      relationTag: isPositive ? 'Concordant' : 'Antagonistic',
      rFormatted,
      summary,
    };
  }

  const summary = isPositive
    ? `Across most profiles these two rise together, yet your ${src.consumerName} (${srcOrd}) and ${tgt.consumerName} (${tgtOrd}) pull apart—creating a distinct personal contrast.`
    : `Typically these two counterbalance each other, yet your ${src.consumerName} (${srcOrd}) and ${tgt.consumerName} (${tgtOrd}) both lean in the same direction, creating dynamic internal tension.`;

  return {
    title: `${src.consumerName} ↔ ${tgt.consumerName}`,
    badgeText: `${src.academicName} · ${tgt.academicName}`,
    relationTag: isPositive ? 'Concordant' : 'Antagonistic',
    rFormatted,
    summary,
  };
}

export function buildShareableSummary(model: TgaModel, profile: ProfileResult): string {
  const modeLabel = profile.mode === 'full' ? 'Precision 221-item' : 'Quick 84-item';
  const lines: string[] = [
    `TraitMap (TGA Persona Atlas) — ${modeLabel} Local Profile (N = ${model.meta.sampleSize.toLocaleString()})`,
    '',
    'CORE FORCES (Level 3 Meta-Traits):',
  ];

  for (const m of model.metaTraits) {
    const label = getConstructLabel(m.id, m.name);
    const pct = Math.round(profile.metaTraits[m.id]?.percentile ?? 50);
    lines.push(`• ${label.consumerName} (${label.academicBadge}): ${formatOrdinal(pct)} percentile`);
  }

  lines.push('', '6 BROAD TRAITS (Level 2):');
  for (const t of model.traits) {
    const label = getConstructLabel(t.id, t.name);
    const pct = Math.round(profile.traits[t.id]?.percentile ?? 50);
    lines.push(`• ${label.consumerName} (${label.academicBadge}): ${formatOrdinal(pct)}`);
  }

  const rankedFacets = model.facets
    .map((f) => ({
      facet: f,
      pct: Math.round(profile.facets[f.id]?.percentile ?? 50),
      dist: Math.abs((profile.facets[f.id]?.percentile ?? 50) - 50),
    }))
    .sort((a, b) => b.dist - a.dist)
    .slice(0, 4);

  lines.push('', 'STANDOUT FACETS:');
  for (const item of rankedFacets) {
    const label = getConstructLabel(item.facet.id, item.facet.name);
    lines.push(`• ${label.consumerName} (${label.academicBadge}): ${formatOrdinal(item.pct)}`);
  }

  if (profile.patterns.length > 0) {
    lines.push('', 'KEY NETWORK COUPLINGS:');
    for (const p of profile.patterns.slice(0, 3)) {
      const formatted = formatPatternInsight(p);
      lines.push(`• ${formatted.title} (${formatted.rFormatted}): ${formatted.summary}`);
    }
  }

  lines.push(
    '',
    'Note: Non-clinical self-reflection profile computed locally from Samo et al. (2025) Taxonomic Graph Analysis.'
  );

  return lines.join('\n');
}

function lowercaseFirst(value: string): string {
  if (!value) return value;
  return value.charAt(0).toLowerCase() + value.slice(1);
}
