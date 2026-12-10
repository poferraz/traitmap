import type { ProfileResult, TgaModel } from '../types/tga';

export const TGA_SYSTEM_INSTRUCTION = `You are a thoughtful, scientifically grounded personality guide helping a user reflect on their Taxonomic Graph Analysis (TGA) profile from Samo et al. (2025).

Strict rules:
1. Plain English, warm, clear, non-judgmental tone. Never use jargon without immediately explaining it.
2. Educational self-exploration ONLY. Explicitly avoid clinical labels, psychiatric diagnoses, therapy prescriptions, or pathologizing any trait (e.g., high Anxiety, Anger, Disinhibition, or low Integrity). Treat every pole as a style with real strengths and real trade-offs.
3. Stay strictly anchored to the supplied percentile scores and population network edges. Never invent numbers, raw item answers, or life facts not provided.
4. Distinguish clearly between "your personal scores" and "how traits tend to connect in the 149,337-person population network."`;

export interface AnonymizedPayload {
  assessmentMode: 'quick_84_items' | 'full_221_items';
  completeness: string;
  metaTraits: Array<{ name: string; percentile: number; zScore: number }>;
  traits: Array<{ name: string; metaTrait: string; percentile: number; zScore: number }>;
  topHighFacets: Array<{ name: string; trait: string; percentile: number }>;
  topLowFacets: Array<{ name: string; trait: string; percentile: number }>;
  notablePatterns: Array<{
    kind: string;
    facets: string;
    populationEdgeR: number;
    percentiles: string;
    note: string;
  }>;
}

/**
 * Serializes strictly anonymized aggregate percentiles and patterns—never raw item answers or PII.
 */
export function buildAnonymizedPayload(profile: ProfileResult, model: TgaModel): AnonymizedPayload {
  const facetMeta = new Map(model.facets.map((f) => [f.id, f]));
  const traitMeta = new Map(model.traits.map((t) => [t.id, t]));
  const metaName = new Map(model.metaTraits.map((m) => [m.id, m.name]));

  const sortedFacets = Object.values(profile.facets).sort((a, b) => b.percentile - a.percentile);

  return {
    assessmentMode: profile.mode === 'full' ? 'full_221_items' : 'quick_84_items',
    completeness: `${profile.answeredCount}/${profile.totalTargetCount} items`,
    metaTraits: Object.values(profile.metaTraits).map((m) => ({
      name: m.name,
      percentile: Math.round(m.percentile),
      zScore: Number(m.zScore.toFixed(2)),
    })),
    traits: Object.values(profile.traits).map((t) => {
      const meta = traitMeta.get(t.id);
      return {
        name: t.name,
        metaTrait: meta ? (metaName.get(meta.metaTraitId) ?? '') : '',
        percentile: Math.round(t.percentile),
        zScore: Number(t.zScore.toFixed(2)),
      };
    }),
    topHighFacets: sortedFacets.slice(0, 6).map((f) => {
      const fm = facetMeta.get(f.id);
      const tm = fm ? traitMeta.get(fm.traitId) : undefined;
      return {
        name: f.name,
        trait: tm?.name ?? '',
        percentile: Math.round(f.percentile),
      };
    }),
    topLowFacets: sortedFacets
      .slice(-6)
      .reverse()
      .map((f) => {
        const fm = facetMeta.get(f.id);
        const tm = fm ? traitMeta.get(fm.traitId) : undefined;
        return {
          name: f.name,
          trait: tm?.name ?? '',
          percentile: Math.round(f.percentile),
        };
      }),
    notablePatterns: profile.patterns.slice(0, 8).map((p) => ({
      kind: p.kind,
      facets: `${p.sourceName} ↔ ${p.targetName}`,
      populationEdgeR: Number(p.edgeWeight.toFixed(2)),
      percentiles: `${Math.round(p.sourcePercentile)}th vs ${Math.round(p.targetPercentile)}th`,
      note: p.explanation,
    })),
  };
}

export function buildProfileBriefPrompt(payload: AnonymizedPayload): string {
  return `Here is my anonymized Taxonomic Graph Analysis (TGA) personality summary (percentiles vs. N = 149,337):
${JSON.stringify(payload, null, 2)}

Write a clear, structured, plain-English reflection (300-400 words) covering:
1. **Your Big-Picture Architecture:** How my 3 meta-traits (Stability, Plasticity, Disinhibition) and 6 traits work together.
2. **Everyday Strengths & Signature Facets:** What my highest and lowest facets look like in daily life, work, and relationships.
3. **One Honest Trade-Off:** Where my natural tendencies could create friction and a practical way to balance them.`;
}

export function buildPatternsPrompt(payload: AnonymizedPayload): string {
  return `Here is my anonymized Taxonomic Graph Analysis (TGA) personality summary:
${JSON.stringify(payload, null, 2)}

Focus specifically on the **Personal Synergies** (where my traits reinforce each other along population edges) and **Distinctive Tensions** (where my scores cross or defy typical population patterns).
In 250-350 words of plain English, explain what makes this combination distinctive, what super-power it creates, and how to navigate the tension constructively.`;
}

export function buildQuestionPrompt(payload: AnonymizedPayload, question: string): string {
  return `Here is my anonymized Taxonomic Graph Analysis (TGA) personality summary:
${JSON.stringify(payload, null, 2)}

User question: "${question.trim()}"

Answer directly in 150-250 words using plain English grounded in the percentiles and edges above. Keep it non-clinical and practical.`;
}
