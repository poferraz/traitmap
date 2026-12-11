import { useMemo } from 'react';
import { getConstructLabel } from '../data/labels';
import type { ResolvedPalette } from '../theme/palette';
import type { ProfileResult, TgaModel } from '../types/tga';
import type { EdgeFilterMode, TierFocus } from './Tower3D';

interface NetworkMap2DProps {
  model: TgaModel;
  profile: ProfileResult;
  palette: ResolvedPalette;
  selectedId: string | null;
  tierFocus: TierFocus;
  edgeFilter: EdgeFilterMode;
  minEdgeWeight: number;
  onSelectNode: (id: string | null) => void;
}

interface PositionedNode {
  id: string;
  x: number;
  y: number;
  r: number;
  color: string;
  label: string;
  pct: number;
  tier: 'meta' | 'trait' | 'facet';
}

export function NetworkMap2D({
  model,
  profile,
  palette,
  selectedId,
  tierFocus,
  edgeFilter,
  minEdgeWeight,
  onSelectNode,
}: NetworkMap2DProps) {
  const width = 920;
  const height = 560;

  const { nodes, nodeMap, hierarchyLines, tierEdges } = useMemo(() => {
    const outNodes: PositionedNode[] = [];
    const map = new Map<string, PositionedNode>();

    // Tier rows: Meta-Traits (top), Traits (middle), Facets (bottom 2-row arc for legibility)
    const showMeta = tierFocus === 'all' || tierFocus === 'meta';
    const showTrait = tierFocus === 'all' || tierFocus === 'trait';
    const showFacet = tierFocus === 'all' || tierFocus === 'facet';

    const metaY = tierFocus === 'meta' ? 270 : 88;
    const traitY = tierFocus === 'trait' ? 270 : 252;

    if (showMeta) {
      model.metaTraits.forEach((m, idx) => {
        const x = 220 + idx * 240;
        const pct = Math.round(profile.metaTraits[m.id]?.percentile ?? 50);
        const lbl = getConstructLabel(m.id, m.name);
        const node: PositionedNode = {
          id: m.id,
          x,
          y: metaY,
          r: tierFocus === 'meta' ? 30 + (pct / 100) * 14 : 20 + (pct / 100) * 10,
          color: palette.metaTraits[m.id] ?? palette.edgePos,
          label: lbl.consumerName,
          pct,
          tier: 'meta',
        };
        outNodes.push(node);
        map.set(m.id, node);
      });
    }

    if (showTrait) {
      model.traits.forEach((t, idx) => {
        const x = 95 + idx * 146;
        const pct = Math.round(profile.traits[t.id]?.percentile ?? 50);
        const lbl = getConstructLabel(t.id, t.name);
        const node: PositionedNode = {
          id: t.id,
          x,
          y: traitY,
          r: tierFocus === 'trait' ? 24 + (pct / 100) * 12 : 16 + (pct / 100) * 8,
          color: palette.traits[t.id] ?? palette.edgePos,
          label: lbl.shortLabel,
          pct,
          tier: 'trait',
        };
        outNodes.push(node);
        map.set(t.id, node);
      });
    }

    if (showFacet) {
      const cols = 14;
      const topRowY = tierFocus === 'facet' ? 185 : 398;
      const botRowY = tierFocus === 'facet' ? 385 : 492;
      model.facets.forEach((f, idx) => {
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const x = 48 + col * 63.4;
        const y = row === 0 ? topRowY : botRowY;
        const pct = Math.round(profile.facets[f.id]?.percentile ?? 50);
        const lbl = getConstructLabel(f.id, f.name);
        const node: PositionedNode = {
          id: f.id,
          x,
          y,
          r: tierFocus === 'facet' ? 12 + (pct / 100) * 8 : 9 + (pct / 100) * 6,
          color: palette.traits[f.traitId] ?? palette.edgePos,
          label: lbl.shortLabel,
          pct,
          tier: 'facet',
        };
        outNodes.push(node);
        map.set(f.id, node);
      });
    }

    const hLines: Array<{ key: string; x1: number; y1: number; x2: number; y2: number; active: boolean }> = [];
    if (tierFocus === 'all') {
      for (const t of model.traits) {
        const tn = map.get(t.id);
        const mn = map.get(t.metaTraitId);
        if (tn && mn) {
          hLines.push({
            key: `hm_${t.id}`,
            x1: mn.x,
            y1: mn.y,
            x2: tn.x,
            y2: tn.y,
            active: !selectedId || selectedId === t.id || selectedId === t.metaTraitId,
          });
        }
      }
      for (const f of model.facets) {
        const fn = map.get(f.id);
        const tn = map.get(f.traitId);
        if (fn && tn) {
          hLines.push({
            key: `hf_${f.id}`,
            x1: tn.x,
            y1: tn.y,
            x2: fn.x,
            y2: fn.y,
            active: !selectedId || selectedId === f.id || selectedId === f.traitId,
          });
        }
      }
    }

    const patternSet = new Set(profile.patterns.map((p) => `${p.sourceId}__${p.targetId}`));
    const collectedEdges: Array<{ key: string; d: string; weight: number; active: boolean }> = [];
    const edgePools = [
      ...(showMeta ? model.edges.metaTraits : []),
      ...(showTrait ? model.edges.traits : []),
      ...(showFacet ? model.edges.facets : []),
    ];

    for (const e of edgePools) {
      if (Math.abs(e.weight) < minEdgeWeight) continue;
      if (edgeFilter === 'positive' && e.weight < 0) continue;
      if (edgeFilter === 'negative' && e.weight > 0) continue;
      if (
        edgeFilter === 'patterns' &&
        !patternSet.has(`${e.source}__${e.target}`) &&
        !patternSet.has(`${e.target}__${e.source}`)
      ) {
        continue;
      }
      const a = map.get(e.source);
      const b = map.get(e.target);
      if (!a || !b) continue;
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5 - Math.min(48, Math.abs(a.x - b.x) * 0.14 + 14);
      const active = !selectedId || selectedId === e.source || selectedId === e.target;
      collectedEdges.push({
        key: `${e.source}_${e.target}`,
        d: `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`,
        weight: e.weight,
        active,
      });
    }

    return { nodes: outNodes, nodeMap: map, hierarchyLines: hLines, tierEdges: collectedEdges };
  }, [model, profile, palette, tierFocus, edgeFilter, minEdgeWeight, selectedId]);

  return (
    <div className="map2d-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="map2d-svg"
        role="img"
        aria-label="Interactive 2D TGA hierarchical personality network"
        onClick={() => onSelectNode(null)}
      >
        <rect width={width} height={height} fill={palette.paper} />

        {/* Tier Band Guides */}
        {tierFocus === 'all' && (
          <g fill={palette.muted} fontSize="11" fontFamily="Funnel Sans, sans-serif">
            <text x="20" y="34" fontWeight="600">
              LEVEL 3 · 3 CORE FORCES
            </text>
            <line x1="20" y1="168" x2={width - 20} y2="168" stroke={palette.rule} strokeDasharray="3 4" />
            <text x="20" y="190" fontWeight="600">
              LEVEL 2 · 6 BROAD TRAITS
            </text>
            <line x1="20" y1="330" x2={width - 20} y2="330" stroke={palette.rule} strokeDasharray="3 4" />
            <text x="20" y="352" fontWeight="600">
              LEVEL 1 · 28 NARROW FACETS
            </text>
          </g>
        )}

        {/* Vertical Hierarchy Links */}
        <g>
          {hierarchyLines.map((l) => (
            <line
              key={l.key}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke={palette.muted}
              strokeWidth="1.2"
              strokeDasharray="3 4"
              strokeOpacity={l.active ? 0.35 : 0.08}
            />
          ))}
        </g>

        {/* Within-Tier Partial Correlation Curves */}
        <g fill="none">
          {tierEdges.map((e) => {
            const isNeg = e.weight < 0;
            return (
              <path
                key={e.key}
                d={e.d}
                stroke={isNeg ? palette.edgeNeg : palette.edgePos}
                strokeWidth={Math.max(1.2, Math.min(3.8, Math.abs(e.weight) * 8))}
                strokeDasharray={isNeg ? '5 4' : undefined}
                strokeOpacity={e.active ? 0.72 : 0.1}
              />
            );
          })}
        </g>

        {/* Pass 1: Node Circles */}
        {nodes.map((n) => {
          const isSelected = selectedId === n.id;
          const isDimmed = selectedId !== null && !isSelected && !nodeMap.get(selectedId);
          return (
            <g
              key={n.id}
              style={{ cursor: 'pointer' }}
              opacity={isDimmed ? 0.45 : 1}
              onClick={(ev) => {
                ev.stopPropagation();
                onSelectNode(isSelected ? null : n.id);
              }}
            >
              {isSelected && (
                <circle cx={n.x} cy={n.y} r={n.r + 5} fill="none" stroke={palette.ink} strokeWidth="2.5" />
              )}
              <circle cx={n.x} cy={n.y} r={Math.max(20, n.r + 6)} fill="transparent" />
              <circle cx={n.x} cy={n.y} r={n.r} fill={n.color} stroke="#FFFFFF" strokeWidth="2.2" />
              <text
                x={n.x}
                y={n.y + 4}
                textAnchor="middle"
                fontSize={n.tier === 'facet' ? 9 : 11}
                fontWeight="600"
                fill="#FFFFFF"
                fontFamily="Spline Sans Mono, monospace"
              >
                {n.pct}
              </text>
            </g>
          );
        })}

        {/* Pass 2: Top-Layer Pill Labels (never overlapped by edges or circles) */}
        {nodes.map((n) => {
          const isSelected = selectedId === n.id;
          const isDimmed = selectedId !== null && !isSelected && !nodeMap.get(selectedId);
          const fontSize = n.tier === 'facet' ? 10 : 11.5;
          const pillH = n.tier === 'facet' ? 16 : 20;
          const pillW = Math.max(42, n.label.length * (n.tier === 'facet' ? 5.6 : 6.7) + 14);
          const labelY = n.y + n.r + 12;

          return (
            <g
              key={`lbl_${n.id}`}
              style={{ cursor: 'pointer' }}
              opacity={isDimmed ? 0.45 : 1}
              onClick={(ev) => {
                ev.stopPropagation();
                onSelectNode(isSelected ? null : n.id);
              }}
            >
              <rect
                x={n.x - pillW / 2}
                y={labelY - pillH / 2}
                width={pillW}
                height={pillH}
                rx={pillH / 2}
                fill="#FFFFFF"
                fillOpacity="0.95"
                stroke={isSelected ? palette.ink : palette.rule}
                strokeWidth={isSelected ? 1.5 : 1}
              />
              <text
                x={n.x}
                y={labelY + fontSize * 0.35}
                textAnchor="middle"
                fontSize={fontSize}
                fontWeight={isSelected ? '600' : '500'}
                fill={palette.ink}
                fontFamily="Funnel Sans, sans-serif"
              >
                {n.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
