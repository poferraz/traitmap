import { Component, type ReactNode, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Billboard, ContactShadows, Line, OrbitControls, RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getConstructLabel } from '../data/labels';
import type { ProfileResult, TgaModel } from '../types/tga';
import type { ResolvedPalette } from '../theme/palette';
import type { TowerLayout3D } from '../viz/layout3d';

export type EdgeFilterMode = 'all' | 'positive' | 'negative' | 'patterns';
export type CameraPreset = 'iso' | 'top' | 'side';
export type TierFocus = 'all' | 'meta' | 'trait' | 'facet';

export interface Tower3DProps {
  model: TgaModel;
  profile: ProfileResult;
  layout: TowerLayout3D;
  palette: ResolvedPalette;
  selectedId: string | null;
  hoveredId: string | null;
  showItemLayer: boolean;
  showAllFacetLabels: boolean;
  edgeFilter: EdgeFilterMode;
  minEdgeWeight: number;
  autoRotate: boolean;
  cameraPreset: CameraPreset;
  tierFocus: TierFocus;
  presetNonce: number;
  isMobile: boolean;
  onSelectNode: (id: string | null) => void;
  onHoverNode: (id: string | null) => void;
  onCanvasReady: (canvas: HTMLCanvasElement) => void;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  iso: { pos: [14.8, 12.8, 18.2], target: [0, 3.9, 0] },
  top: { pos: [0.01, 24.0, 0.01], target: [0, 3.6, 0] },
  side: { pos: [0.2, 4.2, 21.4], target: [0, 3.9, 0] },
};

const TIER_CAMERA_PRESETS: Record<Exclude<TierFocus, 'all'>, { pos: [number, number, number]; target: [number, number, number] }> = {
  meta: { pos: [7.6, 11.4, 9.6], target: [0, 7.8, 0] },
  trait: { pos: [9.8, 7.4, 12.4], target: [0, 3.9, 0] },
  facet: { pos: [11.6, 5.2, 14.8], target: [0, 0.1, 0] },
};

function CameraRig({
  preset,
  tierFocus,
  presetNonce,
  autoRotate,
  showItemLayer,
  isMobile,
}: {
  preset: CameraPreset;
  tierFocus: TierFocus;
  presetNonce: number;
  autoRotate: boolean;
  showItemLayer: boolean;
  isMobile: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  const animRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(...CAMERA_PRESETS.iso.pos),
    targetLook: new THREE.Vector3(...CAMERA_PRESETS.iso.target),
  });

  useEffect(() => {
    const baseCfg = tierFocus === 'all' ? CAMERA_PRESETS[preset] : TIER_CAMERA_PRESETS[tierFocus];
    const yOffset = showItemLayer && tierFocus === 'all' ? -1.4 : 0;
    const distBoost = (showItemLayer && tierFocus === 'all' ? 1.15 : 1.0) * (isMobile ? 1.08 : 1.0);
    animRef.current = {
      active: true,
      targetPos: new THREE.Vector3(baseCfg.pos[0] * distBoost, baseCfg.pos[1] + yOffset, baseCfg.pos[2] * distBoost),
      targetLook: new THREE.Vector3(baseCfg.target[0], baseCfg.target[1] + yOffset, baseCfg.target[2]),
    };
  }, [preset, tierFocus, presetNonce, showItemLayer, isMobile]);

  useFrame((_, delta) => {
    if (!animRef.current.active || !controlsRef.current) return;
    const alpha = Math.min(1, delta * 6.0);
    camera.position.lerp(animRef.current.targetPos, alpha);
    controlsRef.current.target.lerp(animRef.current.targetLook, alpha);
    controlsRef.current.update();
    if (camera.position.distanceTo(animRef.current.targetPos) < 0.04) {
      animRef.current.active = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={5}
      maxDistance={36}
      autoRotate={autoRotate}
      autoRotateSpeed={0.5}
      onStart={() => {
        animRef.current.active = false;
      }}
    />
  );
}

function GlassSlab({
  y,
  width,
  depth,
  label,
  tint,
  ruleColor,
  inkColor,
  lightweight,
}: {
  y: number;
  width: number;
  depth: number;
  label: string;
  tint: string;
  ruleColor: string;
  inkColor: string;
  lightweight: boolean;
}) {
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const borderPoints: [number, number, number][] = [
    [-halfW, y + 0.02, -halfD],
    [halfW, y + 0.02, -halfD],
    [halfW, y + 0.02, halfD],
    [-halfW, y + 0.02, halfD],
    [-halfW, y + 0.02, -halfD],
  ];

  return (
    <group>
      <RoundedBox args={[width, 0.08, depth]} radius={0.04} smoothness={lightweight ? 1 : 2} position={[0, y - 0.045, 0]}>
        {lightweight ? (
          <meshStandardMaterial color={tint} transparent opacity={0.55} roughness={0.45} depthWrite={false} />
        ) : (
          <meshPhysicalMaterial
            color={tint}
            transparent
            opacity={0.48}
            roughness={0.25}
            metalness={0.02}
            clearcoat={0.5}
            clearcoatRoughness={0.22}
            depthWrite={false}
          />
        )}
      </RoundedBox>
      <Line points={borderPoints} color={ruleColor} lineWidth={1.2} transparent opacity={0.9} />
      <Text
        position={[-halfW + 0.35, y + 0.055, halfD - 0.25]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.27}
        color={inkColor}
        anchorX="left"
        anchorY="bottom"
      >
        {label}
      </Text>
    </group>
  );
}

function makeArchedPoints(
  a: [number, number, number],
  b: [number, number, number],
  archHeight: number
): [number, number, number][] {
  const mid: [number, number, number] = [
    (a[0] + b[0]) * 0.5,
    (a[1] + b[1]) * 0.5 + archHeight,
    (a[2] + b[2]) * 0.5,
  ];
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(...a),
    new THREE.Vector3(...mid),
    new THREE.Vector3(...b)
  );
  return curve.getPoints(14).map((p) => [p.x, p.y, p.z] as [number, number, number]);
}

function TowerScene({
  model,
  profile,
  layout,
  palette,
  selectedId,
  hoveredId,
  showItemLayer,
  showAllFacetLabels,
  edgeFilter,
  minEdgeWeight,
  autoRotate,
  cameraPreset,
  tierFocus,
  presetNonce,
  isMobile,
  onSelectNode,
  onHoverNode,
  onCanvasReady,
}: Tower3DProps) {
  const { gl } = useThree();

  useEffect(() => {
    onCanvasReady(gl.domElement);
  }, [gl, onCanvasReady]);

  const activeFocusId = hoveredId ?? selectedId;

  const focusContext = useMemo(() => {
    if (!activeFocusId) return null;
    const related = new Set<string>([activeFocusId]);

    const facet = model.facets.find((f) => f.id === activeFocusId);
    const trait = model.traits.find((t) => t.id === activeFocusId);
    const meta = model.metaTraits.find((m) => m.id === activeFocusId);
    const item = model.items.find((it) => it.id === activeFocusId);

    if (item) {
      related.add(item.facetId);
      related.add(item.traitId);
      related.add(item.metaTraitId);
    } else if (facet) {
      related.add(facet.traitId);
      related.add(facet.metaTraitId);
      facet.itemIds.forEach((id) => related.add(id));
      for (const e of model.edges.facets) {
        if (Math.abs(e.weight) < minEdgeWeight) continue;
        if (e.source === facet.id) related.add(e.target);
        if (e.target === facet.id) related.add(e.source);
      }
    } else if (trait) {
      related.add(trait.metaTraitId);
      trait.facetIds.forEach((id) => related.add(id));
      for (const e of model.edges.traits) {
        if (e.source === trait.id) related.add(e.target);
        if (e.target === trait.id) related.add(e.source);
      }
    } else if (meta) {
      meta.traitIds.forEach((id) => {
        related.add(id);
        const tr = model.traits.find((t) => t.id === id);
        tr?.facetIds.forEach((fid) => related.add(fid));
      });
      for (const e of model.edges.metaTraits) {
        if (e.source === meta.id) related.add(e.target);
        if (e.target === meta.id) related.add(e.source);
      }
    }

    return related;
  }, [activeFocusId, model, minEdgeWeight]);

  const patternEdgeMap = useMemo(() => {
    const map = new Map<string, 'synergy' | 'tension'>();
    for (const p of profile.patterns) {
      map.set(`${p.sourceId}__${p.targetId}`, p.kind);
      map.set(`${p.targetId}__${p.sourceId}`, p.kind);
    }
    return map;
  }, [profile.patterns]);

  const shouldShowEdge = (source: string, target: string, weight: number, isPatternOnlyCheck = true) => {
    if (Math.abs(weight) < minEdgeWeight) return false;
    if (edgeFilter === 'positive' && weight < 0) return false;
    if (edgeFilter === 'negative' && weight > 0) return false;
    if (edgeFilter === 'patterns' && isPatternOnlyCheck) {
      return patternEdgeMap.has(`${source}__${target}`);
    }
    return true;
  };

  const tierDimOpacity = (tier: 'meta' | 'trait' | 'facet') => {
    if (tierFocus === 'all' || tierFocus === tier) return 1;
    return 0.25;
  };

  return (
    <>
      <color attach="background" args={[palette.paper]} />
      <ambientLight intensity={0.95} />
      <directionalLight position={[12, 18, 10]} intensity={1.1} color="#ffffff" />
      <hemisphereLight args={[palette.shade, palette.paper2, 0.45]} />

      <CameraRig
        preset={cameraPreset}
        tierFocus={tierFocus}
        presetNonce={presetNonce}
        autoRotate={autoRotate}
        showItemLayer={showItemLayer}
        isMobile={isMobile}
      />

      {showItemLayer && (
        <GlassSlab
          y={layout.tierY.item}
          width={layout.slabSize.item[0]}
          depth={layout.slabSize.item[1]}
          label="Item Base · 221 IPIP-NEO Items"
          tint={palette.paper2}
          ruleColor={palette.rule}
          inkColor={palette.muted}
          lightweight={isMobile}
        />
      )}
      <GlassSlab
        y={layout.tierY.facet}
        width={layout.slabSize.facet[0]}
        depth={layout.slabSize.facet[1]}
        label="Level 1 · 28 Narrow Facets"
        tint="#ffffff"
        ruleColor={palette.rule}
        inkColor={palette.muted}
        lightweight={isMobile}
      />
      <GlassSlab
        y={layout.tierY.trait}
        width={layout.slabSize.trait[0]}
        depth={layout.slabSize.trait[1]}
        label="Level 2 · 6 Broad Traits"
        tint="#ffffff"
        ruleColor={palette.rule}
        inkColor={palette.muted}
        lightweight={isMobile}
      />
      <GlassSlab
        y={layout.tierY.meta}
        width={layout.slabSize.meta[0]}
        depth={layout.slabSize.meta[1]}
        label="Level 3 · 3 Core Forces"
        tint="#ffffff"
        ruleColor={palette.rule}
        inkColor={palette.muted}
        lightweight={isMobile}
      />

      {!isMobile && (
        <ContactShadows
          position={[0, (showItemLayer ? layout.tierY.item : layout.tierY.facet) - 0.12, 0]}
          opacity={0.14}
          scale={22}
          blur={2.4}
          far={12}
          color={palette.ink2}
        />
      )}

      {/* Cross-Tier Vertical Hierarchy Links */}
      {model.facets.map((f) => {
        const fp = layout.positions[f.id];
        const tp = layout.positions[f.traitId];
        if (!fp || !tp) return null;
        const highlighted = !focusContext || (focusContext.has(f.id) && focusContext.has(f.traitId));
        return (
          <Line
            key={`v_f_${f.id}`}
            points={[
              [fp.x, fp.y + 0.08, fp.z],
              [tp.x, tp.y - 0.12, tp.z],
            ]}
            color={highlighted && focusContext ? palette.edgePos : palette.muted}
            lineWidth={highlighted && focusContext ? 1.8 : 1.0}
            dashed
            dashSize={0.22}
            gapSize={0.16}
            transparent
            opacity={highlighted ? (focusContext ? 0.65 : 0.22) : 0.06}
          />
        );
      })}

      {model.traits.map((t) => {
        const tp = layout.positions[t.id];
        const mp = layout.positions[t.metaTraitId];
        if (!tp || !mp) return null;
        const highlighted = !focusContext || (focusContext.has(t.id) && focusContext.has(t.metaTraitId));
        return (
          <Line
            key={`v_t_${t.id}`}
            points={[
              [tp.x, tp.y + 0.12, tp.z],
              [mp.x, mp.y - 0.14, mp.z],
            ]}
            color={highlighted && focusContext ? palette.edgePos : palette.muted}
            lineWidth={highlighted && focusContext ? 2.1 : 1.15}
            dashed
            dashSize={0.24}
            gapSize={0.16}
            transparent
            opacity={highlighted ? (focusContext ? 0.72 : 0.28) : 0.08}
          />
        );
      })}

      {/* Optional Item Layer */}
      {showItemLayer &&
        model.items.map((item) => {
          const ip = layout.positions[item.id];
          const fp = layout.positions[item.facetId];
          if (!ip || !fp) return null;
          const isRel = !focusContext || focusContext.has(item.id);
          const color = palette.traits[item.traitId] ?? palette.edgePos;
          return (
            <group key={item.id}>
              {(!focusContext || focusContext.has(item.facetId)) && (
                <Line
                  points={[
                    [ip.x, ip.y + 0.05, ip.z],
                    [fp.x, fp.y - 0.08, fp.z],
                  ]}
                  color={palette.muted}
                  lineWidth={0.7}
                  dashed
                  dashSize={0.18}
                  gapSize={0.18}
                  transparent
                  opacity={focusContext ? (isRel ? 0.45 : 0.03) : 0.12}
                />
              )}
              <mesh
                position={[ip.x, ip.y + 0.08, ip.z]}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectNode(item.facetId);
                }}
              >
                <sphereGeometry args={[item.isShortForm ? 0.095 : 0.068, 10, 10]} />
                <meshStandardMaterial color={color} roughness={0.35} transparent opacity={isRel ? 0.85 : 0.15} />
              </mesh>
            </group>
          );
        })}

      {/* Level 1 Facet Within-Tier Edges (Colorblind-Safe: Solid Slate-Blue vs. Dashed Vermilion) */}
      {model.edges.facets.map((e) => {
        if (!shouldShowEdge(e.source, e.target, e.weight, true)) return null;
        const a = layout.positions[e.source];
        const b = layout.positions[e.target];
        if (!a || !b) return null;
        const patternKind = patternEdgeMap.get(`${e.source}__${e.target}`);
        const isRel =
          !focusContext ||
          (focusContext.has(e.source) &&
            focusContext.has(e.target) &&
            (e.source === activeFocusId || e.target === activeFocusId));
        const isNeg = e.weight < 0;
        const baseColor = isNeg ? palette.edgeNeg : palette.edgePos;
        const lw = Math.max(1.0, Math.min(4.4, Math.abs(e.weight) * 11)) * (patternKind ? 1.3 : 1);
        const pts = makeArchedPoints([a.x, a.y + 0.08, a.z], [b.x, b.y + 0.08, b.z], 0.25 + Math.abs(e.weight) * 0.52);

        return (
          <Line
            key={`fe_${e.source}_${e.target}`}
            points={pts}
            color={baseColor}
            lineWidth={lw}
            dashed={isNeg}
            dashSize={0.28}
            gapSize={0.18}
            transparent
            opacity={(isRel ? (patternKind ? 0.92 : 0.62) : 0.08) * tierDimOpacity('facet')}
          />
        );
      })}

      {/* Level 2 Trait Within-Tier Edges */}
      {model.edges.traits.map((e) => {
        if (!shouldShowEdge(e.source, e.target, e.weight, false)) return null;
        const a = layout.positions[e.source];
        const b = layout.positions[e.target];
        if (!a || !b) return null;
        const isRel = !focusContext || e.source === activeFocusId || e.target === activeFocusId;
        const isNeg = e.weight < 0;
        const pts = makeArchedPoints([a.x, a.y + 0.12, a.z], [b.x, b.y + 0.12, b.z], 0.35 + Math.abs(e.weight) * 0.55);
        return (
          <Line
            key={`te_${e.source}_${e.target}`}
            points={pts}
            color={isNeg ? palette.edgeNeg : palette.edgePos}
            lineWidth={Math.max(1.4, Math.min(5.0, Math.abs(e.weight) * 9.5))}
            dashed={isNeg}
            dashSize={0.32}
            gapSize={0.18}
            transparent
            opacity={(isRel ? 0.78 : 0.12) * tierDimOpacity('trait')}
          />
        );
      })}

      {/* Level 3 Meta-Trait Edges */}
      {model.edges.metaTraits.map((e) => {
        if (edgeFilter === 'positive' && e.weight < 0) return null;
        if (edgeFilter === 'negative' && e.weight > 0) return null;
        const a = layout.positions[e.source];
        const b = layout.positions[e.target];
        if (!a || !b) return null;
        const isRel = !focusContext || e.source === activeFocusId || e.target === activeFocusId;
        const isNeg = e.weight < 0;
        const pts = makeArchedPoints([a.x, a.y + 0.14, a.z], [b.x, b.y + 0.14, b.z], 0.42);
        return (
          <Line
            key={`me_${e.source}_${e.target}`}
            points={pts}
            color={isNeg ? palette.edgeNeg : palette.edgePos}
            lineWidth={Math.max(1.8, Math.abs(e.weight) * 7.5)}
            dashed={isNeg}
            dashSize={0.35}
            gapSize={0.2}
            transparent
            opacity={(isRel ? 0.85 : 0.18) * tierDimOpacity('meta')}
          />
        );
      })}

      {/* Level 1: 28 Facet Nodes */}
      {model.facets.map((f) => {
        const p = layout.positions[f.id];
        const score = profile.facets[f.id];
        const pct = score?.percentile ?? 50;
        const radius = 0.16 + (pct / 100) * 0.22;
        const color = palette.traits[f.traitId] ?? palette.edgePos;
        const isSelected = selectedId === f.id;
        const isHovered = hoveredId === f.id;
        const isRelated = !focusContext || focusContext.has(f.id);
        const label = getConstructLabel(f.id, f.name);
        const showLabel =
          showAllFacetLabels ||
          isSelected ||
          isHovered ||
          (tierFocus === 'facet' && !isMobile) ||
          (focusContext !== null && isRelated);

        return (
          <group key={f.id} position={[p.x, p.y + radius + 0.04, p.z]}>
            {/* Enlarged invisible hit-sphere for easy mobile thumb tapping */}
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode(isSelected ? null : f.id);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHoverNode(f.id);
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'auto';
                onHoverNode(null);
              }}
            >
              <sphereGeometry args={[radius * (isMobile ? 1.85 : 1.35), 12, 12]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[radius, isMobile ? 18 : 24, isMobile ? 18 : 24]} />
              <meshStandardMaterial
                color={color}
                roughness={0.28}
                metalness={0.08}
                emissive={isSelected || isHovered ? color : '#000000'}
                emissiveIntensity={isSelected || isHovered ? 0.35 : 0}
                transparent
                opacity={(isRelated ? 0.96 : 0.2) * tierDimOpacity('facet')}
              />
            </mesh>
            {isSelected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -radius + 0.02, 0]}>
                <ringGeometry args={[radius + 0.08, radius + 0.16, 28]} />
                <meshBasicMaterial color={palette.ink} />
              </mesh>
            )}
            {showLabel && (
              <Billboard position={[0, radius + 0.24, 0]}>
                <Text
                  fontSize={0.23}
                  color={palette.ink}
                  anchorX="center"
                  anchorY="bottom"
                  outlineWidth={0.025}
                  outlineColor={palette.paper}
                >
                  {`${label.shortLabel} (${Math.round(pct)}%)`}
                </Text>
              </Billboard>
            )}
          </group>
        );
      })}

      {/* Level 2: 6 Trait Nodes */}
      {model.traits.map((t) => {
        const p = layout.positions[t.id];
        const score = profile.traits[t.id];
        const pct = score?.percentile ?? 50;
        const radius = 0.26 + (pct / 100) * 0.26;
        const color = palette.traits[t.id] ?? palette.edgePos;
        const isSelected = selectedId === t.id;
        const isHovered = hoveredId === t.id;
        const isRelated = !focusContext || focusContext.has(t.id);
        const label = getConstructLabel(t.id, t.name);

        return (
          <group key={t.id} position={[p.x, p.y + radius + 0.05, p.z]}>
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode(isSelected ? null : t.id);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHoverNode(t.id);
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'auto';
                onHoverNode(null);
              }}
            >
              <sphereGeometry args={[radius * (isMobile ? 1.7 : 1.3), 14, 14]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[radius, isMobile ? 20 : 28, isMobile ? 20 : 28]} />
              <meshStandardMaterial
                color={color}
                roughness={0.22}
                metalness={0.12}
                emissive={isSelected || isHovered ? color : '#000000'}
                emissiveIntensity={isSelected || isHovered ? 0.35 : 0}
                transparent
                opacity={(isRelated ? 0.98 : 0.24) * tierDimOpacity('trait')}
              />
            </mesh>
            {isSelected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -radius + 0.02, 0]}>
                <ringGeometry args={[radius + 0.09, radius + 0.18, 28]} />
                <meshBasicMaterial color={palette.ink} />
              </mesh>
            )}
            <Billboard position={[0, radius + 0.28, 0]}>
              <Text
                fontSize={isMobile ? 0.29 : 0.31}
                color={palette.ink}
                anchorX="center"
                anchorY="bottom"
                outlineWidth={0.03}
                outlineColor={palette.paper}
              >
                {`${label.shortLabel} (${Math.round(pct)}%)`}
              </Text>
            </Billboard>
          </group>
        );
      })}

      {/* Level 3: 3 Meta-Trait Nodes */}
      {model.metaTraits.map((m) => {
        const p = layout.positions[m.id];
        const score = profile.metaTraits[m.id];
        const pct = score?.percentile ?? 50;
        const radius = 0.34 + (pct / 100) * 0.28;
        const color = palette.metaTraits[m.id] ?? palette.edgePos;
        const isSelected = selectedId === m.id;
        const isHovered = hoveredId === m.id;
        const isRelated = !focusContext || focusContext.has(m.id);
        const label = getConstructLabel(m.id, m.name);

        return (
          <group key={m.id} position={[p.x, p.y + radius + 0.06, p.z]}>
            <mesh
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode(isSelected ? null : m.id);
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                document.body.style.cursor = 'pointer';
                onHoverNode(m.id);
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'auto';
                onHoverNode(null);
              }}
            >
              <sphereGeometry args={[radius * (isMobile ? 1.65 : 1.3), 14, 14]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
            <mesh>
              <octahedronGeometry args={[radius, 2]} />
              <meshStandardMaterial
                color={color}
                roughness={0.18}
                metalness={0.16}
                emissive={isSelected || isHovered ? color : '#000000'}
                emissiveIntensity={isSelected || isHovered ? 0.35 : 0}
                transparent
                opacity={(isRelated ? 1 : 0.28) * tierDimOpacity('meta')}
              />
            </mesh>
            {isSelected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -radius + 0.02, 0]}>
                <ringGeometry args={[radius + 0.1, radius + 0.2, 28]} />
                <meshBasicMaterial color={palette.ink} />
              </mesh>
            )}
            <Billboard position={[0, radius + 0.32, 0]}>
              <Text
                fontSize={isMobile ? 0.34 : 0.36}
                color={palette.ink}
                anchorX="center"
                anchorY="bottom"
                outlineWidth={0.035}
                outlineColor={palette.paper}
              >
                {`${label.consumerName} (${Math.round(pct)}%)`}
              </Text>
            </Billboard>
          </group>
        );
      })}
    </>
  );
}

class WebGLErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function Tower3D(props: Tower3DProps & { fallback2D?: ReactNode }) {
  const { fallback2D, ...sceneProps } = props;
  return (
    <WebGLErrorBoundary fallback={fallback2D ?? null}>
      <Canvas
        dpr={sceneProps.isMobile ? [1, 1.5] : [1, 2]}
        gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}
        camera={{ position: CAMERA_PRESETS.iso.pos, fov: 42, near: 0.1, far: 120 }}
        onPointerMissed={() => sceneProps.onSelectNode(null)}
        style={{ width: '100%', height: '100%', touchAction: 'none' }}
      >
        <TowerScene {...sceneProps} />
      </Canvas>
    </WebGLErrorBoundary>
  );
}
