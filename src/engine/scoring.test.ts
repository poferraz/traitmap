import { describe, expect, it } from 'vitest';
import modelJson from '../data/tga-model.json';
import goldenJson from '../data/golden-vectors.json';
import { DEMO_PERSONAS } from '../data/demo-personas';
import { scoreAssessment } from './scoring';
import { buildAnonymizedPayload } from '../ai/prompts';
import type { TgaModel } from '../types/tga';

const model = modelJson as unknown as TgaModel;

interface GoldenCase {
  caseId: string;
  rawAnswers: Record<string, number>;
  expectedFull: {
    facets: number[];
    traits: number[];
    metaTraits: number[];
  };
  expectedShort: {
    facets: number[];
    traits: number[];
    metaTraits: number[];
  };
}

describe('TGA Deterministic Scoring Engine', () => {
  it('reproduces all 5 empirical OSF respondents identically in Full (221-item) mode', () => {
    const cases = goldenJson.cases as GoldenCase[];
    expect(cases.length).toBe(5);

    for (const c of cases) {
      const result = scoreAssessment(c.rawAnswers, 'full', model);
      expect(result.isComplete).toBe(true);
      expect(result.answeredCount).toBe(221);

      model.facets.forEach((f, idx) => {
        expect(result.facets[f.id].rawScore).toBeCloseTo(c.expectedFull.facets[idx], 4);
      });
      model.traits.forEach((t, idx) => {
        expect(result.traits[t.id].rawScore).toBeCloseTo(c.expectedFull.traits[idx], 4);
      });
      model.metaTraits.forEach((m, idx) => {
        expect(result.metaTraits[m.id].rawScore).toBeCloseTo(c.expectedFull.metaTraits[idx], 4);
      });
    }
  });

  it('reproduces all 5 empirical OSF respondents identically in Quick (84-item) mode', () => {
    const cases = goldenJson.cases as GoldenCase[];
    const shortIds = new Set(model.items.filter((i) => i.isShortForm).map((i) => i.id));
    expect(shortIds.size).toBe(84);

    for (const c of cases) {
      const shortOnlyAnswers: Record<string, number> = {};
      for (const id of shortIds) {
        shortOnlyAnswers[id] = c.rawAnswers[id];
      }

      const result = scoreAssessment(shortOnlyAnswers, 'short', model);
      expect(result.isComplete).toBe(true);
      expect(result.answeredCount).toBe(84);

      model.facets.forEach((f, idx) => {
        expect(result.facets[f.id].rawScore).toBeCloseTo(c.expectedShort.facets[idx], 4);
      });
      model.traits.forEach((t, idx) => {
        expect(result.traits[t.id].rawScore).toBeCloseTo(c.expectedShort.traits[idx], 4);
      });
      model.metaTraits.forEach((m, idx) => {
        expect(result.metaTraits[m.id].rawScore).toBeCloseTo(c.expectedShort.metaTraits[idx], 4);
      });
    }
  });

  it('scores demo personas cleanly and excludes raw item answers from AI payloads', () => {
    for (const demo of DEMO_PERSONAS) {
      const raw = demo.buildAnswers(model);
      const profile = scoreAssessment(raw, 'full', model);
      expect(profile.isComplete).toBe(true);
      expect(profile.patterns.length).toBeGreaterThan(0);

      const payload = buildAnonymizedPayload(profile, model);
      const serialized = JSON.stringify(payload);
      expect(serialized).not.toContain('item_001');
      expect(serialized).not.toContain('Worry about things');
      expect(payload.metaTraits).toHaveLength(3);
      expect(payload.traits).toHaveLength(6);
    }
  });
});
