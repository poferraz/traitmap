import type { TgaModel } from '../types/tga';

export interface DemoPersona {
  id: string;
  label: string;
  summary: string;
  buildAnswers: (model: TgaModel) => Record<string, number>;
}

function makeTargetAnswers(
  model: TgaModel,
  facetTargets: Record<string, number> // -1 (low) to +1 (high)
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const item of model.items) {
    const dir = facetTargets[item.facetId] ?? 0;
    // If dir > 0, score high on named facet: raw=5 for +loading, raw=1 for -loading
    // Deterministic slight nuance based on item index so percentiles look natural (not all 99.9 / 0.1)
    const sign = item.firstLoading >= 0 ? 1 : -1;
    const desired = dir * sign;
    let val = 3;
    if (desired >= 0.75) val = item.index % 4 === 0 ? 4 : 5;
    else if (desired >= 0.3) val = 4;
    else if (desired <= -0.75) val = item.index % 4 === 0 ? 2 : 1;
    else if (desired <= -0.3) val = 2;
    out[item.id] = val;
  }
  return out;
}

export const DEMO_PERSONAS: DemoPersona[] = [
  {
    id: 'restless-architect',
    label: 'Restless Architect',
    summary: 'High Intellect, Orderliness, and Introspection paired with elevated Anxiety and Calmness contrast.',
    buildAnswers: (model) =>
      makeTargetAnswers(model, {
        f_01: 0.85, // Anxiety
        f_02: -0.45, // Gregariousness
        f_03: 0.1, // Trust
        f_04: 0.65, // Self-efficacy
        f_05: 0.25, // Anger
        f_06: 0.75, // Fairness
        f_07: 0.85, // Orderliness
        f_08: 0.4, // Dominance
        f_09: 0.65, // Emotionality
        f_10: 0.45, // Adventurousness
        f_11: 0.8, // Determination
        f_12: -0.4, // Excitement-seeking
        f_13: 0.95, // Intellect
        f_14: -0.5, // Attention-seeking
        f_15: -0.1, // Cheerfulness
        f_16: 0.55, // Liberalism
        f_17: 0.8, // Artistic Interests
        f_18: 0.5, // Empathy
        f_19: 0.85, // Work Ethic
        f_20: 0.75, // Cautiousness
        f_21: -0.6, // Manipulativeness
        f_22: 0.4, // Humility
        f_23: 0.9, // Introspection
        f_24: 0.8, // Honesty
        f_25: -0.35, // Immoderation
        f_26: 0.65, // Self-discipline
        f_27: -0.6, // Recklessness
        f_28: -0.55, // Calmness
      }),
  },
  {
    id: 'steady-catalyst',
    label: 'Steady Catalyst',
    summary: 'High Sociability, Empathy, Calmness, and Integrity with strong emotional Stability.',
    buildAnswers: (model) =>
      makeTargetAnswers(model, {
        f_01: -0.8, // Anxiety
        f_02: 0.85, // Gregariousness
        f_03: 0.85, // Trust
        f_04: 0.7, // Self-efficacy
        f_05: -0.75, // Anger
        f_06: 0.8, // Fairness
        f_07: 0.45, // Orderliness
        f_08: 0.35, // Dominance
        f_09: 0.2, // Emotionality
        f_10: 0.5, // Adventurousness
        f_11: 0.65, // Determination
        f_12: 0.2, // Excitement-seeking
        f_13: 0.4, // Intellect
        f_14: 0.5, // Attention-seeking
        f_15: 0.85, // Cheerfulness
        f_16: 0.2, // Liberalism
        f_17: 0.45, // Artistic Interests
        f_18: 0.9, // Empathy
        f_19: 0.6, // Work Ethic
        f_20: 0.45, // Cautiousness
        f_21: -0.8, // Manipulativeness
        f_22: 0.75, // Humility
        f_23: 0.25, // Introspection
        f_24: 0.85, // Honesty
        f_25: -0.5, // Immoderation
        f_26: 0.6, // Self-discipline
        f_27: -0.35, // Recklessness
        f_28: 0.8, // Calmness
      }),
  },
  {
    id: 'bold-improviser',
    label: 'Bold Improviser',
    summary: 'High Adventurousness, Excitement-seeking, and Dominance paired with spontaneous Cautiousness tension.',
    buildAnswers: (model) =>
      makeTargetAnswers(model, {
        f_01: -0.45, // Anxiety
        f_02: 0.75, // Gregariousness
        f_03: 0.15, // Trust
        f_04: 0.75, // Self-efficacy
        f_05: 0.3, // Anger
        f_06: -0.35, // Fairness
        f_07: -0.65, // Orderliness
        f_08: 0.85, // Dominance
        f_09: 0.3, // Emotionality
        f_10: 0.9, // Adventurousness
        f_11: 0.45, // Determination
        f_12: 0.95, // Excitement-seeking
        f_13: 0.65, // Intellect
        f_14: 0.8, // Attention-seeking
        f_15: 0.7, // Cheerfulness
        f_16: 0.6, // Liberalism
        f_17: 0.5, // Artistic Interests
        f_18: 0.15, // Empathy
        f_19: 0.2, // Work Ethic
        f_20: -0.8, // Cautiousness
        f_21: 0.55, // Manipulativeness
        f_22: -0.45, // Humility
        f_23: 0.35, // Introspection
        f_24: -0.25, // Honesty
        f_25: 0.75, // Immoderation
        f_26: -0.5, // Self-discipline
        f_27: 0.9, // Recklessness
        f_28: -0.35, // Calmness
      }),
  },
];
