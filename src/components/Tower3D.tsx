import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Billboard, ContactShadows, Line, OrbitControls, RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { ProfileResult, TgaModel } from '../types/tga';
import type { ResolvedPalette } from '../theme/palette';
import type { TowerLayout3D } from '../viz/layout3d';

export type EdgeFilterMode = 'all' | 'positive' | 'negative' | 'patterns';
export type CameraPreset = 'iso' | 'top' | 'side';

interface Tower3DProps {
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
  presetNonce: number;
  onSelectNode: (id: string | null) => void;
  onHoverNode: (id: string | null) => void;
  onCanvasReady: (canvas: HTMLCanvasElement) => void;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  iso: { pos: [15.4, 13.6, 18.8], target: [0, 4.1, 0] },
  top: { pos: [0.01, 24.5, 0.01], target: [0, 3.6, 0] },
  side: { pos: [0.2, 4.3, 21.8], target: [0, 4.1, 0] },
};

function CameraRig({
  preset,
  presetNonce,
  autoRotate,
  showItemLayer,
}: {
  preset: CameraPreset;
  presetNonce: number;
  autoRotate: boolean;
  showItemLayer: boolean;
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
    const cfg = CAMERA_PRESETS[preset];
    const yOffset = showItemLayer ? -1.4 : 0;
    const distBoost = showItemLayer ? 1.15 : 1.0;
    animRef.current = {
      active: true,
      targetPos: new THREE.Vector3(cfg.pos[0] * distBoost, cfg.pos[1] + yOffset, cfg.pos[2] * distBoost),
      targetLook: new THREE.Vector3(cfg.target[0], cfg.target[1] + yOffset, cfg.target[2]),
    };
  }, [preset, presetNonce, showItemLayer]);

  useFrame((_, delta) => {
    if (!animRef.current.active || !controlsRef.current) return;
    const alpha = Math.min(1, delta * 5.5);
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
      autoRotateSpeed={0.55}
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
}: {
  y: number;
  width: number;
  depth: number;
  label: string;
  tint: string;
  ruleColor: string;
  inkColor: string;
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
      <RoundedBox args={[width, 0.09, depth]} radius={0.045} smoothness={2} position={[0, y - 0.05, 0]}>
        <meshPhysicalMaterial
          color={tint}
          transparent
          opacity={0.42}
          roughness={0.22}
          metalness={0.04}
          clearcoat={0.65}
          clearcoatRoughness={0.18}
          depthWrite={false}
        />
      </RoundedBox>
      <Line points={borderPoints} color={ruleColor} lineWidth={1.2} transparent opacity={0.85} />
      <Text
        position={[-halfW + 0.35, y + 0.06, halfD - 0.25]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.28}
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
  presetNonce,
  onSelectNode,
  onHoverNode,
  onCanvasReady,
}: Tower3DProps) {
  const { gl } = useThree();

  useEffect(() => {
    onCanvasReady(gl.domElement);
  }, [gl, onCanvasReady]);

  const activeFocusId = hoveredId ?? selectedId;

  // Build adjacency & vertical lineage sets for the focused node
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

  // Index personal synergy/tension edge lookup
  const patternEdgeMap = useMemo(() => {
    const map = new Map<string, 'synergy' | 'tension'>();
    for (const p of profile.patterns) {
      const k1 = `${p.sourceId}__${p.targetId}`;
      const k2 = `${p.targetId}__${p.sourceId}`;
      map.set(k1, p.kind);
      map.set(k2, p.kind);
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

  return (
    <>
      <color attach="background" args={[palette.paper]} />
      <ambientLight intensity={0.95} />
      <directionalLight position={[12, 18, 10]} intensity={1.15} color="#ffffff" />
      <hemisphereLight args={[palette.shade, palette.paper2, 0.45]} />

      <CameraRig
        preset={cameraPreset}
        presetNonce={presetNonce}
        autoRotate={autoRotate}
        showItemLayer={showItemLayer}
      />

      {/* Glass Slabs */}
      {showItemLayer && (
        <GlassSlab
          y={layout.tierY.item}
          width={layout.slabSize.item[0]}
          depth={layout.slabSize.item[1]}
          label="Item Base Layer · 221 IPIP-NEO Items"
          tint={palette.paper2}
          ruleColor={palette.rule}
          inkColor={palette.muted}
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
      />
      <GlassSlab
        y={layout.tierY.trait}
        width={layout.slabSize.trait[0]}
        depth={layout.slabSize.trait[1]}
        label="Level 2 · 6 Broad Traits"
        tint="#ffffff"
        ruleColor={palette.rule}
        inkColor={palette.muted}
      />
      <GlassSlab
        y={layout.tierY.meta}
        width={layout.slabSize.meta[0]}
        depth={layout.slabSize.meta[1]}
        label="Level 3 · 3 Meta-Traits"
        tint="#ffffff"
        ruleColor={palette.rule}
        inkColor={palette.muted}
      />

      <ContactShadows
        position={[0, (showItemLayer ? layout.tierY.item : layout.tierY.facet) - 0.12, 0]}
        opacity={0.18}
        scale={22}
        blur={2.4}
        far={12}
        color={palette.accent}
      />

      {/* Cross-Tier Dashed Vertical Links: Facets -> Traits */}
      {model.facets.map((f) => {
        const fp = layout.positions[f.id];
        const tp = layout.positions[f.traitId];
        if (!fp || !tp) return null;
        const highlighted =
          !focusContext || (focusContext.has(f.id) && focusContext.has(f.traitId));
        return (
          <Line
            key={`v_f_${f.id}`}
            points={[
              [fp.x, fp.y + 0.08, fp.z],
              [tp.x, tp.y - 0.12, tp.z],
            ]}
            color={highlighted && focusContext ? palette.accent : palette.muted}
            lineWidth={highlighted && focusContext ? 1.8 : 1.0}
            dashed
            dashSize={0.22}
            gapSize={0.16}
            transparent
            opacity={highlighted ? (focusContext ? 0.72 : 0.26) : 0.06}
          />
        );
      })}

      {/* Cross-Tier Dashed Vertical Links: Traits -> Meta-Traits */}
      {model.traits.map((t) => {
        const tp = layout.positions[t.id];
        const mp = layout.positions[t.metaTraitId];
        if (!tp || !mp) return null;
        const highlighted =
          !focusContext || (focusContext.has(t.id) && focusContext.has(t.metaTraitId));
        return (
          <Line
            key={`v_t_${t.id}`}
            points={[
              [tp.x, tp.y + 0.12, tp.z],
              [mp.x, mp.y - 0.14, mp.z],
            ]}
            color={highlighted && focusContext ? palette.accent : palette.muted}
            lineWidth={highlighted && focusContext ? 2.1 : 1.15}
            dashed
            dashSize={0.24}
            gapSize={0.16}
            transparent
            opacity={highlighted ? (focusContext ? 0.8 : 0.34) : 0.08}
          />
        );
      })}

      {/* Optional Item-Tier Dashed Vertical Links & Nodes (221 items) */}
      {showItemLayer &&
        model.items.map((item) => {
          const ip = layout.positions[item.id];
          const fp = layout.positions[item.facetId];
          if (!ip || !fp) return null;
          const isRel = !focusContext || focusContext.has(item.id);
          const color = palette.traits[item.traitId] ?? palette.accent;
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
                <sphereGeometry args={[item.isShortForm ? 0.095 : 0.068, 12, 12]} />
                <meshStandardMaterial
                  color={color}
                  roughness={0.35}
                  transparent
                  opacity={isRel ? 0.85 : 0.15}
                />
              </mesh>
            </group>
          );
        })}

      {showItemLayer &&
        model.edges.items.map((e, idx) => {
          if (!shouldShowEdge(e.source, e.target, e.weight, false)) return null;
          const a = layout.positions[e.source];
          const b = layout.positions[e.target];
          if (!a || !b) return null;
          const isRel = !focusContext || (focusContext.has(e.source) && focusContext.has(e.target));
          return (
            <Line
              key={`ie_${idx}`}
              points={[
                [a.x, a.y + 0.06, a.z],
                [b.x, b.y + 0.06, b.z],
              ]}
              color={e.weight >= 0 ? palette.edgePos : palette.edgeNeg}
              lineWidth={Math.max(0.7, Math.abs(e.weight) * 4)}
              transparent
              opacity={isRel ? 0.34 : 0.04}
            />
          );
        })}

      {/* Level 1 Facet Within-Tier Edges */}
      {model.edges.facets.map((e) => {
        if (!shouldShowEdge(e.source, e.target, e.weight, true)) return null;
        const a = layout.positions[e.source];
        const b = layout.positions[e.target];
        if (!a || !b) return null;
        const patternKind = patternEdgeMap.get(`${e.source}__${e.target}`);
        const isRel =
          !focusContext ||
          (focusContext.has(e.source) && focusContext.has(e.target) && (e.source === activeFocusId || e.target === activeFocusId));
        const baseColor =
          patternKind === 'tension'
            ? palette.tension
            : e.weight >= 0
              ? palette.edgePos
              : palette.edgeNeg;
        const lw = Math.max(1.0, Math.min(4.8, Math.abs(e.weight) * 12)) * (patternKind ? 1.35 : 1);
        const pts = makeArchedPoints([a.x, a.y + 0.08, a.z], [b.x, b.y + 0.08, b.z], 0.25 + Math.abs(e.weight) * 0.55);

        return (
          <Line
            key={`fe_${e.source}_${e.target}`}
            points={pts}
            color={baseColor}
            lineWidth={lw}
            transparent
            opacity={isRel ? (patternKind ? 0.92 : 0.62) : 0.08}
          />
        );
      })}

      {/* Level 2 Trait Within-Tier Edges */}
      {model.edges.traits.map((e) => {
        if (!shouldShowEdge(e.source, e.target, e.weight, false)) return null;
        const a = layout.positions[e.source];
        const b = layout.positions[e.target];
        if (!a || !b) return null;
        const isRel = !focusContext || (e.source === activeFocusId || e.target === activeFocusId);
        const pts = makeArchedPoints([a.x, a.y + 0.12, a.z], [b.x, b.y + 0.12, b.z], 0.35 + Math.abs(e.weight) * 0.6);
        return (
          <Line
            key={`te_${e.source}_${e.target}`}
            points={pts}
            color={e.weight >= 0 ? palette.edgePos : palette.edgeNeg}
            lineWidth={Math.max(1.4, Math.min(5.2, Math.abs(e.weight) * 10))}
            transparent
            opacity={isRel ? 0.78 : 0.12}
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
        const isRel = !focusContext || (e.source === activeFocusId || e.target === activeFocusId);
        const pts = makeArchedPoints([a.x, a.y + 0.14, a.z], [b.x, b.y + 0.14, b.z], 0.42);
        return (
          <Line
            key={`me_${e.source}_${e.target}`}
            points={pts}
            color={e.weight >= 0 ? palette.edgePos : palette.edgeNeg}
            lineWidth={Math.max(1.8, Math.abs(e.weight) * 8)}
            transparent
            opacity={isRel ? 0.85 : 0.18}
          />
        );
      })}

      {/* Level 1: 28 Facet Nodes */}
      {model.facets.map((f) => {
        const p = layout.positions[f.id];
        const score = profile.facets[f.id];
        const pct = score?.percentile ?? 50;
        const radius = 0.16 + (pct / 100) * 0.22;
        const color = palette.traits[f.traitId] ?? palette.accent;
        const isSelected = selectedId === f.id;
        const isHovered = hoveredId === f.id;
        const isRelated = !focusContext || focusContext.has(f.id);
        const showLabel = showAllFacetLabels || isSelected || isHovered || (focusContext !== null && isRelated);

        return (
          <group key={f.id} position={[p.x, p.y + radius + 0.04, p.z]}>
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
              <sphereGeometry args={[radius, 24, 24]} />
              <meshStandardMaterial
                color={color}
                roughness={0.28}
                metalness={0.08}
                emissive={isSelected || isHovered ? color : '#000000'}
                emissiveIntensity={isSelected || isHovered ? 0.35 : 0}
                transparent
                opacity={isRelated ? 0.95 : 0.22}
              />
            </mesh>
            {isSelected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -radius + 0.02, 0]}>
                <ringGeometry args={[radius + 0.08, radius + 0.16, 32]} />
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
                  {`${f.name} (${Math.round(pct)}%)`}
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
        const color = palette.traits[t.id] ?? palette.accent;
        const isSelected = selectedId === t.id;
        const isHovered = hoveredId === t.id;
        const isRelated = !focusContext || focusContext.has(t.id);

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
              <sphereGeometry args={[radius, 28, 28]} />
              <meshStandardMaterial
                color={color}
                roughness={0.22}
                metalness={0.12}
                emissive={isSelected || isHovered ? color : '#000000'}
                emissiveIntensity={isSelected || isHovered ? 0.35 : 0}
                transparent
                opacity={isRelated ? 0.98 : 0.24}
              />
            </mesh>
            <Billboard position={[0, radius + 0.28, 0]}>
              <Text
                fontSize={0.32}
                color={palette.ink}
                anchorX="center"
                anchorY="bottom"
                outlineWidth={0.03}
                outlineColor={palette.paper}
              >
                {`${t.name} (${Math.round(pct)}%)`}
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
        const color = palette.metaTraits[m.id] ?? palette.accent;
        const isSelected = selectedId === m.id;
        const isHovered = hoveredId === m.id;
        const isRelated = !focusContext || focusContext.has(m.id);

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
              <octahedronGeometry args={[radius, 2]} />
              <meshStandardMaterial
                color={color}
                roughness={0.18}
                metalness={0.16}
                emissive={isSelected || isHovered ? color : '#000000'}
                emissiveIntensity={isSelected || isHovered ? 0.35 : 0}
                transparent
                opacity={isRelated ? 1 : 0.28}
              />
            </mesh>
            <Billboard position={[0, radius + 0.32, 0]}>
              <Text
                fontSize={0.38}
                color={palette.ink}
                anchorX="center"
                anchorY="bottom"
                outlineWidth={0.035}
                outlineColor={palette.paper}
              >
                {`${m.name} (${Math.round(pct)}%)`}
              </Text>
            </Billboard>
          </group>
        );
      })}
    </>
  );
}

export function Tower3D(props: Tower3DProps) {
  return (
    <Canvas
      gl={{ antialias: true, preserveDrawingBuffer: true }}
      camera={{ position: CAMERA_PRESETS.iso.pos, fov: 42, near: 0.1, far: 120 }}
      onPointerMissed={() => props.onSelectNode(null)}
      style={{ width: '100%', height: '100%' }}
    >
      <TowerScene {...props} />
    </Canvas>
  );
}
