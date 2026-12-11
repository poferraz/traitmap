import { getConstructLabel } from '../data/labels';
import type { ProfileResult, TgaModel } from '../types/tga';
import type { ResolvedPalette } from '../theme/palette';
import type { TowerLayout3D } from './layout3d';

/**
 * Generates a deterministic, publication-clean 2.5D stacked SVG diagram
 * matching the user's current scored TGA hierarchy and colorblind-safe edges.
 */
export function buildProfileSvg(
  model: TgaModel,
  profile: ProfileResult,
  layout: TowerLayout3D,
  palette: ResolvedPalette
): string {
  const width = 1280;
  const height = 940;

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
    `<text x="56" y="54" font-family="Funnel Display, system-ui, sans-serif" font-size="28" font-weight="600" fill="${palette.ink}">TraitMap · TGA Persona Atlas</text>`,
    `<text x="56" y="80" font-size="14" fill="${palette.muted}">Samo et al. (2025) · N = 149,337 norm baseline · Mode: ${profile.mode === 'full' ? 'Precision (221 items)' : 'Quick (84 items)'}</text>`
  );

  const tiers: Array<{ key: 'facet' | 'trait' | 'meta'; title: string }> = [
    { key: 'facet', title: 'Level 1 · 28 Narrow Facets' },
    { key: 'trait', title: 'Level 2 · 6 Broad Traits' },
    { key: 'meta', title: 'Level 3 · 3 Core Forces (Meta-Traits)' },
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
      `<polygon points="${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]} ${p4[0]},${p4[1]}" fill="#ffffff" fill-opacity="0.78" stroke="${palette.rule}" stroke-width="1.5"/>`,
      `<text x="${p4[0] + 10}" y="${p4[1] - 10}" font-size="12" font-weight="600" fill="${palette.muted}">${escapeXml(tier.title)}</text>`
    );
  }

  // Vertical hierarchy links
  parts.push('<g stroke-dasharray="3 4" stroke-opacity="0.32" stroke-width="1.1">');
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

  // Within-tier edges (Colorblind-Safe: Solid Slate-Blue vs. Dashed Vermilion)
  const renderEdgeGroup = (edges: typeof model.edges.facets, minWeight: number, opacity: number) => {
    for (const e of edges) {
      if (Math.abs(e.weight) < minWeight) continue;
      const a = layout.positions[e.source];
      const b = layout.positions[e.target];
      if (!a || !b) continue;
      const [x1, y1] = project(a.x, a.y, a.z);
      const [x2, y2] = project(b.x, b.y, b.z);
      const isNeg = e.weight < 0;
      const color = isNeg ? palette.edgeNeg : palette.edgePos;
      const sw = Math.max(1.0, Math.min(4.0, Math.abs(e.weight) * 8));
      const dash = isNeg ? ' stroke-dasharray="5 4"' : '';
      parts.push(
        `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${sw.toFixed(1)}" stroke-opacity="${opacity}"${dash}/>`
      );
    }
  };
  renderEdgeGroup(model.edges.facets, 0.06, 0.58);
  renderEdgeGroup(model.edges.traits, 0.03, 0.74);
  renderEdgeGroup(model.edges.metaTraits, 0.02, 0.82);

  const labelParts: string[] = [];
  const pushPillLabel = (cx: number, cy: number, text: string, fontSize: number, bold: boolean) => {
    const pillH = Math.round(fontSize * 1.65);
    const pillW = Math.max(48, Math.round(text.length * fontSize * 0.56 + fontSize * 1.25));
    const rx = (pillH / 2).toFixed(1);
    labelParts.push(
      `<rect x="${(cx - pillW / 2).toFixed(1)}" y="${(cy - pillH / 2).toFixed(1)}" width="${pillW}" height="${pillH}" rx="${rx}" fill="#ffffff" fill-opacity="0.94" stroke="${palette.rule}" stroke-width="1"/>`,
      `<text x="${cx}" y="${(cy + fontSize * 0.35).toFixed(1)}" text-anchor="middle" font-size="${fontSize}" font-weight="${bold ? '600' : '500'}" fill="${palette.ink}">${escapeXml(text)}</text>`
    );
  };

  // Facets
  for (const f of model.facets) {
    const p = layout.positions[f.id];
    const score = profile.facets[f.id];
    const [cx, cy] = project(p.x, p.y, p.z);
    const r = 6 + (score.percentile / 100) * 10;
    const color = palette.traits[f.traitId] ?? palette.edgePos;
    const lbl = getConstructLabel(f.id, f.name);
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="${color}" fill-opacity="0.9" stroke="#ffffff" stroke-width="1.5"/>`
    );
    pushPillLabel(cx, cy + r + 13, `${lbl.shortLabel} (${Math.round(score.percentile)}%)`, 10, false);
  }

  // Traits
  for (const t of model.traits) {
    const p = layout.positions[t.id];
    const score = profile.traits[t.id];
    const [cx, cy] = project(p.x, p.y, p.z);
    const r = 10 + (score.percentile / 100) * 12;
    const color = palette.traits[t.id] ?? palette.edgePos;
    const lbl = getConstructLabel(t.id, t.name);
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="${color}" stroke="#ffffff" stroke-width="2"/>`
    );
    pushPillLabel(cx, cy - r - 14, `${lbl.consumerName} (${Math.round(score.percentile)}%)`, 12, true);
  }

  // Meta-Traits
  for (const m of model.metaTraits) {
    const p = layout.positions[m.id];
    const score = profile.metaTraits[m.id];
    const [cx, cy] = project(p.x, p.y, p.z);
    const r = 13 + (score.percentile / 100) * 13;
    const color = palette.metaTraits[m.id] ?? palette.edgePos;
    const lbl = getConstructLabel(m.id, m.name);
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="${color}" stroke="#ffffff" stroke-width="2.5"/>`
    );
    pushPillLabel(
      cx,
      cy - r - 16,
      `${lbl.consumerName} · ${lbl.academicName} (${Math.round(score.percentile)}%)`,
      13.5,
      true
    );
  }

  // Render all pill labels on top so lines never cut across text
  parts.push(...labelParts);

  // Colorblind-safe footer legend
  parts.push(
    `<text x="56" y="900" font-size="12" fill="${palette.muted}">Solid slate-blue = concordant (+r) · Dashed vermilion = antagonistic (−r) · Dotted vertical = TGA loadings · Non-clinical self-reflection</text>`,
    `</g></svg>`
  );

  return parts.join('\n');
}

/**
 * Rasterizes an SVG string into a crisp high-DPI PNG data URL so PNG export
 * works reliably from any tab (including Summary or 2D mode).
 */
export async function svgToPngDataUrl(svgString: string, width = 1280, height = 940): Promise<string> {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Failed to load SVG for PNG conversion'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function escapeXml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}
