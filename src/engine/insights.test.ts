import { describe, expect, it } from 'vitest';
import modelJson from '../data/tga-model.json';
import { getConstructLabel } from '../data/labels';
import { buildShareableSummary, describeConstructStanding } from './insights';
import { scoreAssessment } from './scoring';
import type { TgaModel } from '../types/tga';

const MODEL = modelJson as unknown as TgaModel;

describe('Consumer Labels & Deterministic Insights', () => {
  it('maps every meta-trait, trait, and facet in tga-model.json to a distinct consumer label and TGA badge', () => {
    for (const m of MODEL.metaTraits) {
      const label = getConstructLabel(m.id, m.name);
      expect(label.consumerName.length).toBeGreaterThan(2);
      expect(label.academicBadge).toBe(`TGA · ${m.name}`);
      expect(label.consumerName).not.toBe(m.name);
    }
    for (const t of MODEL.traits) {
      const label = getConstructLabel(t.id, t.name);
      expect(label.consumerName.length).toBeGreaterThan(2);
      expect(label.academicBadge).toBe(`TGA · ${t.name}`);
    }
    for (const f of MODEL.facets) {
      const label = getConstructLabel(f.id, f.name);
      expect(label.consumerName.length).toBeGreaterThan(2);
      expect(label.academicBadge).toBe(`TGA · ${f.name}`);
    }
  });

  it('produces percentile-anchored, non-clinical standing descriptions', () => {
    const f = MODEL.facets[0];
    const highCopy = describeConstructStanding(f.id, f.name, 84, f.plainSummary, f.highPole, f.lowPole);
    const midCopy = describeConstructStanding(f.id, f.name, 50, f.plainSummary, f.highPole, f.lowPole);
    const lowCopy = describeConstructStanding(f.id, f.name, 14, f.plainSummary, f.highPole, f.lowPole);

    expect(highCopy).toContain('84th percentile');
    expect(highCopy).toContain('149,337');
    expect(midCopy).toContain('50th percentile');
    expect(lowCopy).toContain('14th percentile');

    for (const text of [highCopy, midCopy, lowCopy]) {
      expect(text.toLowerCase()).not.toContain('diagnos');
      expect(text.toLowerCase()).not.toContain('disorder');
      expect(text.toLowerCase()).not.toContain('pathology');
    }
  });

  it('builds a shareable summary containing all 3 meta-traits, 6 traits, and non-clinical notice', () => {
    const answers: Record<string, number> = {};
    MODEL.items.forEach((it, idx) => {
      answers[it.id] = (idx % 5) + 1;
    });
    const profile = scoreAssessment(answers, 'full', MODEL);
    const summary = buildShareableSummary(MODEL, profile);

    expect(summary).toContain('TraitMap (TGA Persona Atlas)');
    expect(summary).toContain('Inner Grounding (TGA · Stability)');
    expect(summary).toContain('Expansive Energy (TGA · Plasticity)');
    expect(summary).toContain('Unfiltered Drive (TGA · Disinhibition)');
    expect(summary).toContain('Emotional Sensitivity (TGA · Neuroticism)');
    expect(summary).toContain('Non-clinical self-reflection profile');
  });
});
