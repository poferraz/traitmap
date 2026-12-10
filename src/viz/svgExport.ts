import type { ProfileResult, TgaModel } from '../types/tga';
import type { ResolvedPalette } from '../theme/palette';
import type { TowerLayout3D } from './layout3d';

/**
 * Generates a deterministic, publication-clean 2.5D stacked SVG diagram
 * matching the user's current scored TGA hierarchy and population edges.
 */
export function buildProfileSvg(
  model: TgaModel,
  profile: ProfileResult,
  layout: TowerLayout3D,
  palette: ResolvedPalette
): string {
  const width = 1280;
  const height = 940;

  // Map 3D (x, z, y) into crisp 2.5D isometric screen coordinates
  const project = (x: number, y: number, z: number): [number, number] => {
    const sx = width * 0.5 + x * 66 + z * 16;
    const sy = 640 - y * 48 + z * 24;
    return [Math.round(sx * 10) / 10, Math.round(sy * 10) / 10];
  };

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">`,
    `<rect width="${width}" height="${height}" fill="${palette.paper}"/>`,
    `<g font-family="Funnel Sans, system-ui, sans-serif">`,
    `<text x="56" y="54" font-family="Funnel Display, system-ui, sans-serif" font-size="28" fill="${palette.ink}">TGA Personality Atlas</text>`,
    `<text x="56" y="80" font-size="14" fill="${palette.muted}">Samo et al. (2025) · N = 149,337 norm baseline · Mode: ${profile.mode === 'full' ? 'Precision (221 items)' : 'Quick (84 items)'}</text>`
  );

  // Tier bands
  const tiers: Array<{ key: 'facet' | 'trait' | 'meta'; title: string }> = [
    { key: 'facet', title: 'Level 1 · 28 Narrow Facets' },
    { key: 'trait', title: 'Level 2 · 6 Broad Traits' },
    { key: 'meta', title: 'Level 3 · 3 Meta-Traits' },
  ];

  for (const tier of tiers) {
    const [sw, sd] = layout.slabSize[tier.key];
    const y = layout.tierY[tier.key];
    const hw = sw * 0.5;
    const hd = sd * 0.5;
    const p1 = project(-hw, y, -hd);
    const p2 = project(hw, y, -hd);
    const p3 = project(hw, y, hd);
    const p4 = project(-hw, y, hd);
    parts.push(
      `<polygon points="${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]} ${p4[0]},${p4[1]}" fill="#ffffff" fill-opacity="0.72" stroke="${palette.rule}" stroke-width="1.5"/>`,
      `<text x="${p4[0] + 10}" y="${p4[1] - 10}" font-size="12" font-weight="500" fill="${palette.muted}">${escapeXml(tier.title)}</text>`
    );
  }

  // Dashed vertical hierarchy edges
  parts.push('<g stroke-dasharray="4 4" stroke-opacity="0.34" stroke-width="1.2">');
  for (const f of model.facets) {
    const fp = layout.positions[f.id];
    const tp = layout.positions[f.traitId];
    if (!fp || !tp) continue;
    const [x1, y1] = project(fp.x, fp.y, fp.z);
    const [x2, y2] = project(tp.x, tp.y, tp.z);
    parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${palette.muted}"/>`);
  }
  for (const t of model.traits) {
    const tp = layout.positions[t.id];
    const mp = layout.positions[t.metaTraitId];
    if (!tp || !mp) continue;
    const [x1, y1] = project(tp.x, tp.y, tp.z);
    const [x2, y2] = project(mp.x, mp.y, mp.z);
    parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${palette.muted}"/>`);
  }
  parts.push('</g>');

  // Within-tier edges
  const renderEdgeGroup = (edges: typeof model.edges.facets, minWeight: number, opacity: number) => {
    for (const e of edges) {
      if (Math.abs(e.weight) < minWeight) continue;
      const a = layout.positions[e.source];
      const b = layout.positions[e.target];
      if (!a || !b) continue;
      const [x1, y1] = project(a.x, a.y, a.z);
      const [x2, y2] = project(b.x, b.y, b.z);
      const color = e.weight >= 0 ? palette.edgePos : palette.edgeNeg;
      const sw = Math.max(0.8, Math.min(4.2, Math.abs(e.weight) * 8));
      parts.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${sw.toFixed(1)}" stroke-opacity="${opacity}"/>`
      );
    }
  };
  renderEdgeGroup(model.edges.facets, 0.06, 0.55);
  renderEdgeGroup(model.edges.traits, 0.03, 0.72);
  renderEdgeGroup(model.edges.metaTraits, 0.02, 0.8);

  // Nodes
  for (const f of model.facets) {
    const p = layout.positions[f.id];
    const score = profile.facets[f.id];
    const [cx, cy] = project(p.x, p.y, p.z);
    const r = 6 + (score.percentile / 100) * 10;
    const color = palette.traits[f.traitId] ?? palette.accent;
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="${color}" fill-opacity="0.88" stroke="#ffffff" stroke-width="1.5"/>`,
      `<text x="${cx}" y="${cy + r + 12}" text-anchor="middle" font-size="10.5" fill="${palette.ink}">${escapeXml(f.name)} (${Math.round(score.percentile)}%)</text>`
    );
  }

  for (const t of model.traits) {
    const p = layout.positions[t.id];
    const score = profile.traits[t.id];
    const [cx, cy] = project(p.x, p.y, p.z);
    const r = 10 + (score.percentile / 100) * 12;
    const color = palette.traits[t.id] ?? palette.accent;
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="${color}" stroke="#ffffff" stroke-width="2"/>`,
      `<text x="${cx}" y="${cy - r - 7}" text-anchor="middle" font-size="13" font-weight="500" fill="${palette.ink}">${escapeXml(t.name)} (${Math.round(score.percentile)}%)</text>`
    );
  }

  for (const m of model.metaTraits) {
    const p = layout.positions[m.id];
    const score = profile.metaTraits[m.id];
    const [cx, cy] = project(p.x, p.y, p.z);
    const r = 13 + (score.percentile / 100) * 13;
    const color = palette.metaTraits[m.id] ?? palette.accent;
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="${color}" stroke="#ffffff" stroke-width="2.5"/>`,
      `<text x="${cx}" y="${cy - r - 9}" text-anchor="middle" font-size="15" font-weight="500" fill="${palette.ink}">${escapeXml(m.name)} (${Math.round(score.percentile)}%)</text>`
    );
  }

  // Footer legend
  parts.push(
    `<text x="56" y="900" font-size="12" fill="${palette.muted}">Green lines = positive population partial correlation · Red lines = negative partial correlation · Dashed lines = TGA hierarchical loadings · Node size = your percentile</text>`,
    `</g></svg>`
  );

  return parts.join('\n');
}

function escapeXml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
