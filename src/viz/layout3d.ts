import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';
import type { TgaModel } from '../types/tga';

export interface NodePosition3D {
  id: string;
  tier: 'item' | 'facet' | 'trait' | 'meta';
  x: number;
  y: number;
  z: number;
  traitId: string;
  metaTraitId: string;
}

export interface TowerLayout3D {
  positions: Record<string, NodePosition3D>;
  tierY: {
    item: number;
    facet: number;
    trait: number;
    meta: number;
  };
  slabSize: {
    item: [number, number];
    facet: [number, number];
    trait: [number, number];
    meta: [number, number];
  };
}

interface SimNode extends SimulationNodeDatum {
  id: string;
  x: number;
  y: number;
  groupIndex: number;
}

interface SimLink extends SimulationLinkDatum<SimNode> {
  weight: number;
}

const TIER_Y = {
  item: -3.8,
  facet: 0.0,
  trait: 3.9,
  meta: 7.8,
};

const SLAB_SIZE: TowerLayout3D['slabSize'] = {
  item: [14.8, 11.4],
  facet: [13.6, 10.2],
  trait: [10.4, 7.6],
  meta: [7.6, 5.2],
};

/**
 * Computes a deterministic 3D stacked-plane layout:
 * - Level 1 (28 Facets) clustered via d3-force by population partial correlations + trait hubs
 * - Level 2 (6 Traits) positioned near the centroids of their child facets and refined against trait edges
 * - Level 3 (3 Meta-Traits) positioned in a balanced triangle above their child traits
 * - Optional Level 0 (221 Items) arranged around their parent facets
 */
export function computeTowerLayout(model: TgaModel): TowerLayout3D {
  const positions: Record<string, NodePosition3D> = {};

  // 1. Seed 6 trait anchors in a clean ellipse so related facet clusters sit cleanly on the facet plane
  const traitAnchors = new Map<string, { x: number; z: number }>();
  model.traits.forEach((trait, idx) => {
    const angle = (idx / model.traits.length) * Math.PI * 2 - Math.PI / 6;
    traitAnchors.set(trait.id, {
      x: Math.cos(angle) * 3.4,
      z: Math.sin(angle) * 2.5,
    });
  });

  // 2. Layout 28 Facets on Tier 1 (Y = 0)
  const facetNodes: SimNode[] = model.facets.map((f, idx) => {
    const anchor = traitAnchors.get(f.traitId) ?? { x: 0, z: 0 };
    const jitterAngle = (idx * 2.39996) % (Math.PI * 2);
    return {
      id: f.id,
      x: anchor.x + Math.cos(jitterAngle) * 0.9,
      y: anchor.z + Math.sin(jitterAngle) * 0.9,
      groupIndex: f.index,
    };
  });

  const facetLinks: SimLink[] = model.edges.facets
    .filter((e) => Math.abs(e.weight) >= 0.05)
    .map((e) => ({
      source: e.source,
      target: e.target,
      weight: Math.abs(e.weight),
    }));

  const facetById = new Map(model.facets.map((f) => [f.id, f]));

  const facetSim = forceSimulation<SimNode>(facetNodes)
    .force(
      'link',
      forceLink<SimNode, SimLink>(facetLinks)
        .id((d) => d.id)
        .distance((l) => 2.8 - Math.min(1.6, l.weight * 3.2))
        .strength((l) => Math.min(0.65, l.weight * 1.4))
    )
    .force('charge', forceManyBody().strength(-1.8))
    .force('collide', forceCollide(0.95))
    .force(
      'x',
      forceX<SimNode>((d) => traitAnchors.get(facetById.get(d.id)?.traitId ?? '')?.x ?? 0).strength(0.28)
    )
    .force(
      'y',
      forceY<SimNode>((d) => traitAnchors.get(facetById.get(d.id)?.traitId ?? '')?.z ?? 0).strength(0.28)
    )
    .force('center', forceCenter(0, 0))
    .stop();

  for (let i = 0; i < 320; i++) facetSim.tick();

  // Clamp inside facet glass slab
  for (const n of facetNodes) {
    const f = facetById.get(n.id)!;
    positions[n.id] = {
      id: n.id,
      tier: 'facet',
      x: clamp(n.x, -5.6, 5.6),
      y: TIER_Y.facet,
      z: clamp(n.y, -4.0, 4.0),
      traitId: f.traitId,
      metaTraitId: f.metaTraitId,
    };
  }

  // 3. Layout 6 Traits on Tier 2 (Y = 4.5) near child facet centroids
  const traitNodes: SimNode[] = model.traits.map((trait) => {
    const children = trait.facetIds.map((id) => positions[id]).filter(Boolean);
    const cx = children.length ? children.reduce((s, c) => s + c.x, 0) / children.length : 0;
    const cz = children.length ? children.reduce((s, c) => s + c.z, 0) / children.length : 0;
    return {
      id: trait.id,
      x: cx * 0.85,
      y: cz * 0.85,
      groupIndex: trait.index,
    };
  });

  const traitCentroid = new Map(traitNodes.map((n) => [n.id, { x: n.x, z: n.y }]));
  const traitLinks: SimLink[] = model.edges.traits.map((e) => ({
    source: e.source,
    target: e.target,
    weight: Math.abs(e.weight),
  }));

  const traitSim = forceSimulation<SimNode>(traitNodes)
    .force(
      'link',
      forceLink<SimNode, SimLink>(traitLinks)
        .id((d) => d.id)
        .distance(3.9)
        .strength((l) => Math.min(0.35, l.weight))
    )
    .force('charge', forceManyBody().strength(-5.2))
    .force('collide', forceCollide(2.15))
    .force(
      'x',
      forceX<SimNode>((d) => traitCentroid.get(d.id)?.x ?? 0).strength(0.32)
    )
    .force(
      'y',
      forceY<SimNode>((d) => traitCentroid.get(d.id)?.z ?? 0).strength(0.32)
    )
    .force('center', forceCenter(0, 0))
    .stop();

  for (let i = 0; i < 240; i++) traitSim.tick();

  for (const n of traitNodes) {
    const t = model.traits.find((tr) => tr.id === n.id)!;
    positions[n.id] = {
      id: n.id,
      tier: 'trait',
      x: clamp(n.x, -4.4, 4.4),
      y: TIER_Y.trait,
      z: clamp(n.y, -3.1, 3.1),
      traitId: t.id,
      metaTraitId: t.metaTraitId,
    };
  }

  // 4. Layout 3 Meta-Traits on Tier 3 (Y = 9.0) in a wide well-separated triangle
  const metaAngles = [-Math.PI * 0.72, Math.PI * 0.12, Math.PI * 0.68];
  const metaNodes: SimNode[] = model.metaTraits.map((meta, idx) => {
    const angle = metaAngles[idx % metaAngles.length];
    return {
      id: meta.id,
      x: Math.cos(angle) * 2.55,
      y: Math.sin(angle) * 1.75,
      groupIndex: meta.index,
    };
  });

  for (const n of metaNodes) {
    const m = model.metaTraits.find((mt) => mt.id === n.id)!;
    positions[n.id] = {
      id: n.id,
      tier: 'meta',
      x: clamp(n.x, -3.1, 3.1),
      y: TIER_Y.meta,
      z: clamp(n.y, -2.0, 2.0),
      traitId: '',
      metaTraitId: m.id,
    };
  }

  // 5. Layout 221 Items on optional Tier 0 (Y = -4.4) arranged neatly around parent facet projection
  const itemsByFacet = new Map<string, typeof model.items>();
  for (const item of model.items) {
    const arr = itemsByFacet.get(item.facetId) ?? [];
    arr.push(item);
    itemsByFacet.set(item.facetId, arr);
  }

  for (const [facetId, list] of itemsByFacet.entries()) {
    const fPos = positions[facetId];
    const count = list.length;
    list.forEach((item, idx) => {
      const ringRadius = count <= 4 ? 0.35 : 0.35 + Math.floor(idx / 7) * 0.28;
      const angle = ((idx % 7) / Math.min(7, count)) * Math.PI * 2 + (idx >= 7 ? 0.45 : 0);
      positions[item.id] = {
        id: item.id,
        tier: 'item',
        x: clamp(fPos.x * 1.06 + Math.cos(angle) * ringRadius, -6.5, 6.5),
        y: TIER_Y.item,
        z: clamp(fPos.z * 1.06 + Math.sin(angle) * ringRadius, -4.8, 4.8),
        traitId: item.traitId,
        metaTraitId: item.metaTraitId,
      };
    });
  }

  return {
    positions,
    tierY: TIER_Y,
    slabSize: SLAB_SIZE,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
