import { describe, expect, it } from 'vitest';
import { computeNodeFocusView } from './cameraFocus';

describe('computeNodeFocusView', () => {
  it('produces outward unobstructed framing and normalized bestDir', () => {
    const backLeftFacet = computeNodeFocusView(
      { id: 'f_01', tier: 'facet', x: -4.2, y: 0, z: -3.1 },
      0.32,
      false
    );

    // Target centers on sphere + label height
    expect(backLeftFacet.target[0]).toBeCloseTo(-4.2, 5);
    expect(backLeftFacet.target[1]).toBeCloseTo(0.32 * 1.15, 5);
    expect(backLeftFacet.target[2]).toBeCloseTo(-3.1, 5);

    // Outward vector should point negative in X and Z (looking inward from outside the back-left corner)
    expect(backLeftFacet.bestDir[0]).toBeLessThan(0);
    expect(backLeftFacet.bestDir[2]).toBeLessThan(0);
    expect(backLeftFacet.bestDir[1]).toBeGreaterThan(0);

    // bestDir must be unit length
    const len = Math.hypot(...backLeftFacet.bestDir);
    expect(len).toBeCloseTo(1, 5);
  });

  it('frames facets closer than traits and traits closer than meta-traits', () => {
    const facet = computeNodeFocusView({ id: 'f_01', tier: 'facet', x: 2, y: 0, z: 2 }, 0.25, false);
    const trait = computeNodeFocusView({ id: 't_1', tier: 'trait', x: 2, y: 3.9, z: 2 }, 0.4, false);
    const meta = computeNodeFocusView({ id: 'm_1', tier: 'meta', x: 2, y: 7.8, z: 2 }, 0.5, false);

    const dist = (v: ReturnType<typeof computeNodeFocusView>) =>
      Math.hypot(
        v.idealPos[0] - v.target[0],
        v.idealPos[1] - v.target[1],
        v.idealPos[2] - v.target[2]
      );

    expect(dist(facet)).toBeLessThan(dist(trait));
    expect(dist(trait)).toBeLessThan(dist(meta));
  });
});
