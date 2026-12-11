export interface ConstructLabel {
  id: string;
  consumerName: string;
  academicName: string;
  academicBadge: string;
  shortLabel: string;
  axisTag: string;
}

const META_LABELS: Record<string, { consumerName: string; academicName: string; shortLabel: string; axisTag: string }> = {
  m_1: {
    consumerName: 'Inner Grounding',
    academicName: 'Stability',
    shortLabel: 'Grounding',
    axisTag: 'Stability Axis',
  },
  m_2: {
    consumerName: 'Expansive Energy',
    academicName: 'Plasticity',
    shortLabel: 'Expansion',
    axisTag: 'Plasticity Axis',
  },
  m_3: {
    consumerName: 'Unfiltered Drive',
    academicName: 'Disinhibition',
    shortLabel: 'Drive',
    axisTag: 'Disinhibition Axis',
  },
};

const TRAIT_LABELS: Record<string, { consumerName: string; academicName: string; shortLabel: string; axisTag: string }> = {
  t_1: {
    consumerName: 'Emotional Sensitivity',
    academicName: 'Neuroticism',
    shortLabel: 'Sensitivity',
    axisTag: 'Stability Axis',
  },
  t_2: {
    consumerName: 'Social Warmth',
    academicName: 'Sociability',
    shortLabel: 'Warmth',
    axisTag: 'Plasticity Axis',
  },
  t_3: {
    consumerName: 'Structured Follow-Through',
    academicName: 'Conscientiousness',
    shortLabel: 'Follow-Through',
    axisTag: 'Stability Axis',
  },
  t_4: {
    consumerName: 'Principled Steadiness',
    academicName: 'Integrity',
    shortLabel: 'Principles',
    axisTag: 'Disinhibition Axis',
  },
  t_5: {
    consumerName: 'Curiosity & Exploration',
    academicName: 'Openness to Experience',
    shortLabel: 'Curiosity',
    axisTag: 'Plasticity Axis',
  },
  t_6: {
    consumerName: 'Spontaneity & Pace',
    academicName: 'Impulsivity',
    shortLabel: 'Spontaneity',
    axisTag: 'Disinhibition Axis',
  },
};

const FACET_LABELS: Record<string, { consumerName: string; academicName: string; shortLabel: string }> = {
  f_01: { consumerName: 'Alert Vigilance', academicName: 'Anxiety', shortLabel: 'Vigilance' },
  f_02: { consumerName: 'Social Gathering', academicName: 'Gregariousness', shortLabel: 'Gathering' },
  f_03: { consumerName: 'Open Trust', academicName: 'Trust', shortLabel: 'Trust' },
  f_04: { consumerName: 'Grounded Capability', academicName: 'Self-efficacy', shortLabel: 'Capability' },
  f_05: { consumerName: 'Quick Friction', academicName: 'Anger', shortLabel: 'Friction' },
  f_06: { consumerName: 'Fair Play', academicName: 'Fairness', shortLabel: 'Fair Play' },
  f_07: { consumerName: 'Order & Structure', academicName: 'Orderliness', shortLabel: 'Orderliness' },
  f_08: { consumerName: 'Assertive Presence', academicName: 'Dominance', shortLabel: 'Presence' },
  f_09: { consumerName: 'Emotional Depth', academicName: 'Emotionality', shortLabel: 'Depth' },
  f_10: { consumerName: 'Novelty Seeking', academicName: 'Adventurousness', shortLabel: 'Novelty' },
  f_11: { consumerName: 'Goal Persistence', academicName: 'Determination', shortLabel: 'Persistence' },
  f_12: { consumerName: 'High-Stimulation Drive', academicName: 'Excitement-seeking', shortLabel: 'Stimulation' },
  f_13: { consumerName: 'Conceptual Curiosity', academicName: 'Intellect', shortLabel: 'Intellect' },
  f_14: { consumerName: 'Expressive Visibility', academicName: 'Attention-seeking', shortLabel: 'Visibility' },
  f_15: { consumerName: 'Upbeat Warmth', academicName: 'Cheerfulness', shortLabel: 'Cheerfulness' },
  f_16: { consumerName: 'Conventional Questioning', academicName: 'Liberalism', shortLabel: 'Questioning' },
  f_17: { consumerName: 'Aesthetic Appreciation', academicName: 'Artistic Interests', shortLabel: 'Aesthetics' },
  f_18: { consumerName: 'Empathic Attunement', academicName: 'Empathy', shortLabel: 'Empathy' },
  f_19: { consumerName: 'Diligent Craft', academicName: 'Work Ethic', shortLabel: 'Work Ethic' },
  f_20: { consumerName: 'Deliberate Foresight', academicName: 'Cautiousness', shortLabel: 'Foresight' },
  f_21: { consumerName: 'Strategic Persuasion', academicName: 'Manipulativeness', shortLabel: 'Persuasion' },
  f_22: { consumerName: 'Quiet Modesty', academicName: 'Humility', shortLabel: 'Modesty' },
  f_23: { consumerName: 'Reflective Inwardness', academicName: 'Introspection', shortLabel: 'Reflection' },
  f_24: { consumerName: 'Candid Directness', academicName: 'Honesty', shortLabel: 'Candor' },
  f_25: { consumerName: 'Appetite & Craving', academicName: 'Immoderation', shortLabel: 'Appetite' },
  f_26: { consumerName: 'Steady Follow-Through', academicName: 'Self-discipline', shortLabel: 'Discipline' },
  f_27: { consumerName: 'Bold Risk-Taking', academicName: 'Recklessness', shortLabel: 'Risk-Taking' },
  f_28: { consumerName: 'Even-Keeled Composure', academicName: 'Calmness', shortLabel: 'Composure' },
};

export function getConstructLabel(id: string, fallbackAcademicName?: string): ConstructLabel {
  const meta = META_LABELS[id];
  if (meta) {
    return {
      id,
      consumerName: meta.consumerName,
      academicName: meta.academicName,
      academicBadge: `TGA · ${meta.academicName}`,
      shortLabel: meta.shortLabel,
      axisTag: meta.axisTag,
    };
  }

  const trait = TRAIT_LABELS[id];
  if (trait) {
    return {
      id,
      consumerName: trait.consumerName,
      academicName: trait.academicName,
      academicBadge: `TGA · ${trait.academicName}`,
      shortLabel: trait.shortLabel,
      axisTag: trait.axisTag,
    };
  }

  const facet = FACET_LABELS[id];
  if (facet) {
    return {
      id,
      consumerName: facet.consumerName,
      academicName: facet.academicName,
      academicBadge: `TGA · ${facet.academicName}`,
      shortLabel: facet.shortLabel,
      axisTag: 'TGA Facet',
    };
  }

  const safeName = fallbackAcademicName ?? id;
  return {
    id,
    consumerName: safeName,
    academicName: safeName,
    academicBadge: `TGA · ${safeName}`,
    shortLabel: safeName,
    axisTag: 'TGA Construct',
  };
}

export function getAxisColorVar(metaTraitId: string): string {
  if (metaTraitId === 'm_1') return 'var(--color-meta-1)';
  if (metaTraitId === 'm_2') return 'var(--color-meta-2)';
  return 'var(--color-meta-3)';
}

export function getAxisSoftVar(metaTraitId: string): string {
  if (metaTraitId === 'm_1') return 'var(--color-meta-1-soft)';
  if (metaTraitId === 'm_2') return 'var(--color-meta-2-soft)';
  return 'var(--color-meta-3-soft)';
}

export function getAxisInkVar(metaTraitId: string): string {
  if (metaTraitId === 'm_1') return 'var(--color-meta-1-ink)';
  if (metaTraitId === 'm_2') return 'var(--color-meta-2-ink)';
  return 'var(--color-meta-3-ink)';
}
