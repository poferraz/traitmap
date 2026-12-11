import { Component, type ReactNode, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Billboard,
  ContactShadows,
  Environment,
  Lightformer,
  Line,
  OrbitControls,
  RoundedBox,
  Text,
} from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getConstructLabel } from '../data/labels';
import type { ProfileResult, TgaModel } from '../types/tga';
import type { ResolvedPalette } from '../theme/palette';
import { computeNodeFocusView, type NodeFocusView } from '../viz/cameraFocus';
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
  iso: { pos: [16.2, 12.4, 19.8], target: [0, 3.4, 0] },
  top: { pos: [0.01, 24.5, 0.01], target: [0, 3.5, 0] },
  side: { pos: [0.2, 4.0, 22.0], target: [0, 3.6, 0] },
};

const TIER_CAMERA_PRESETS: Record<Exclude<TierFocus, 'all'>, { pos: [number, number, number]; target: [number, number, number] }> = {
  meta: { pos: [7.6, 11.4, 9.6], target: [0, 7.8, 0] },
  trait: { pos: [9.8, 7.4, 12.4], target: [0, 3.9, 0] },
  facet: { pos: [11.6, 5.2, 14.8], target: [0, 0.1, 0] },
};

/** Generates a shared soft radial contact-shadow texture so spheres sit visibly on the glass slabs. */
function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(24, 34, 47, 0.42)');
  grad.addColorStop(0.45, 'rgba(24, 34, 47, 0.18)');
  grad.addColorStop(1, 'rgba(24, 34, 47, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Generates a crisp repeating vermilion & warm-ivory ring texture for Antagonistic (-r) 3D cables. */
function createStripedCableTexture(vermilionHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 8;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = vermilionHex;
  ctx.fillRect(0, 0, 34, 8);
  ctx.fillStyle = '#F7F5EE';
  ctx.fillRect(34, 0, 30, 8);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function StudioLighting({ isMobile }: { isMobile: boolean }) {
  return (
    <Environment resolution={isMobile ? 128 : 256} frames={1}>
      {/* Overhead main studio softbox */}
      <Lightformer
        form="rect"
        intensity={2.6}
        color="#FFFFFF"
        position={[0, 12, 2]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[16, 12, 1]}
      />
      {/* Left warm key softbox */}
      <Lightformer
        form="rect"
        intensity={1.7}
        color="#FFF9EF"
        position={[-11, 6, 8]}
        rotation={[0, Math.PI / 3, 0]}
        scale={[8, 6, 1]}
      />
      {/* Right cool fill strip for crisp billiard-ball edge reflections */}
      <Lightformer
        form="rect"
        intensity={1.35}
        color="#F0F5FA"
        position={[11, 5, -6]}
        rotation={[0, -Math.PI * 0.75, 0]}
        scale={[9, 5, 1]}
      />
      {/* Subtle overhead rim accent */}
      <Lightformer
        form="ring"
        intensity={0.9}
        color="#FFFFFF"
        position={[0, 10, -10]}
        rotation={[Math.PI / 4, 0, 0]}
        scale={[8, 8, 1]}
      />
    </Environment>
  );
}

function CameraRig({
  preset,
  tierFocus,
  presetNonce,
  autoRotate,
  showItemLayer,
  isMobile,
  selectedNodeFocus,
}: {
  preset: CameraPreset;
  tierFocus: TierFocus;
  presetNonce: number;
  autoRotate: boolean;
  showItemLayer: boolean;
  isMobile: boolean;
  selectedNodeFocus: NodeFocusView | null;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, gl } = useThree();
  const animRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(...CAMERA_PRESETS.iso.pos),
    targetLook: new THREE.Vector3(...CAMERA_PRESETS.iso.target),
  });

  const activePointersRef = useRef<Set<number>>(new Set());
  const zoomGuideUntilRef = useRef<number>(0);
  const prevDistRef = useRef<number>(Infinity);
  const prevSelectionIdRef = useRef<string | null>(null);

  useEffect(() => {
    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      activePointersRef.current.add(e.pointerId);
    };
    const onPointerUp = (e: PointerEvent) => {
      activePointersRef.current.delete(e.pointerId);
    };
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY < 0 && selectedNodeFocus) {
        animRef.current.active = false;
        zoomGuideUntilRef.current = performance.now() + 300;
      }
    };
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl, selectedNodeFocus]);

  useEffect(() => {
    const nextSelId = selectedNodeFocus?.id ?? null;
    const selectionChanged = nextSelId !== prevSelectionIdRef.current;
    prevSelectionIdRef.current = nextSelId;
    zoomGuideUntilRef.current = 0;

    if (selectedNodeFocus && selectionChanged) {
      animRef.current = {
        active: true,
        targetPos: new THREE.Vector3(...selectedNodeFocus.idealPos),
        targetLook: new THREE.Vector3(...selectedNodeFocus.target),
      };
      prevDistRef.current = Infinity;
      return;
    }

    if (!selectedNodeFocus || !selectionChanged) {
      const baseCfg = tierFocus === 'all' ? CAMERA_PRESETS[preset] : TIER_CAMERA_PRESETS[tierFocus];
      const yOffset = showItemLayer && tierFocus === 'all' ? -1.4 : 0;
      const distBoost = (showItemLayer && tierFocus === 'all' ? 1.15 : 1.0) * (isMobile ? 1.08 : 1.0);
      animRef.current = {
        active: true,
        targetPos: new THREE.Vector3(baseCfg.pos[0] * distBoost, baseCfg.pos[1] + yOffset, baseCfg.pos[2] * distBoost),
        targetLook: new THREE.Vector3(baseCfg.target[0], baseCfg.target[1] + yOffset, baseCfg.target[2]),
      };
      prevDistRef.current = Infinity;
    }
  }, [preset, tierFocus, presetNonce, showItemLayer, isMobile, selectedNodeFocus]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (animRef.current.active) {
      const alpha = Math.min(1, delta * 6.2);
      camera.position.lerp(animRef.current.targetPos, alpha);
      controls.target.lerp(animRef.current.targetLook, alpha);
      controls.update();
      if (
        camera.position.distanceTo(animRef.current.targetPos) < 0.04 &&
        controls.target.distanceTo(animRef.current.targetLook) < 0.03
      ) {
        animRef.current.active = false;
      }
      prevDistRef.current = camera.position.distanceTo(controls.target);
      return;
    }

    if (!selectedNodeFocus) return;

    const curDist = camera.position.distanceTo(controls.target);
    const pointerCount = activePointersRef.current.size;

    // Detect pinch zoom-in (2+ touch pointers shrinking distance)
    if (pointerCount >= 2 && curDist < prevDistRef.current - 0.01) {
      zoomGuideUntilRef.current = performance.now() + 240;
    }
    prevDistRef.current = curDist;

    // Steer camera cleanly toward the ball's best unobstructed angle while zooming in
    if (performance.now() < zoomGuideUntilRef.current && pointerCount !== 1) {
      const targetVec = new THREE.Vector3(...selectedNodeFocus.target);
      const bestDirVec = new THREE.Vector3(...selectedNodeFocus.bestDir);
      controls.target.lerp(targetVec, Math.min(1, delta * 10));

      const offset = camera.position.clone().sub(controls.target);
      const dist = Math.max(2.1, offset.length());
      if (dist > 0.001) {
        const curDir = offset.normalize();
        curDir.lerp(bestDirVec, Math.min(1, delta * 5.2)).normalize();
        camera.position.copy(controls.target).addScaledVector(curDir, dist);
      }
      controls.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={selectedNodeFocus ? 2.1 : 5}
      maxDistance={36}
      autoRotate={autoRotate && !selectedNodeFocus}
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
  inkColor,
  lightweight,
}: {
  y: number;
  width: number;
  depth: number;
  label: string;
  inkColor: string;
  lightweight: boolean;
}) {
  const slabThickness = 0.085;
  const halfW = width * 0.5;
  const halfD = depth * 0.5;
  const topBorder: [number, number, number][] = [
    [-halfW, y + 0.002, -halfD],
    [halfW, y + 0.002, -halfD],
    [halfW, y + 0.002, halfD],
    [-halfW, y + 0.002, halfD],
    [-halfW, y + 0.002, -halfD],
  ];
  const bottomBorder: [number, number, number][] = [
    [-halfW, y - slabThickness, -halfD],
    [halfW, y - slabThickness, -halfD],
    [halfW, y - slabThickness, halfD],
    [-halfW, y - slabThickness, halfD],
    [-halfW, y - slabThickness, -halfD],
  ];
  const cornerInset = 0.34;
  const corners: [number, number][] = [
    [-halfW + cornerInset, -halfD + cornerInset],
    [halfW - cornerInset, -halfD + cornerInset],
    [halfW - cornerInset, halfD - cornerInset],
    [-halfW + cornerInset, halfD - cornerInset],
  ];

  return (
    <group>
      {/* Top surface sits exactly at y so resting spheres align flush */}
      <RoundedBox
        args={[width, slabThickness, depth]}
        radius={0.035}
        smoothness={lightweight ? 1 : 2}
        position={[0, y - slabThickness * 0.5, 0]}
      >
        <meshPhysicalMaterial
          color="#edf4f2"
          transparent
          opacity={lightweight ? 0.36 : 0.28}
          roughness={0.08}
          metalness={0.02}
          clearcoat={1.0}
          clearcoatRoughness={0.05}
          envMapIntensity={1.15}
          depthWrite={false}
        />
      </RoundedBox>
      {/* Float-glass beveled edge rim */}
      <Line points={topBorder} color="#84a49e" lineWidth={1.15} transparent opacity={0.85} />
      <Line points={bottomBorder} color="#70918b" lineWidth={0.95} transparent opacity={0.65} />

      {/* 4 subtle corner acrylic standoffs */}
      {corners.map(([cx, cz], idx) => (
        <mesh key={idx} position={[cx, y - slabThickness - 0.055, cz]}>
          <cylinderGeometry args={[0.1, 0.1, 0.11, 14]} />
          <meshPhysicalMaterial
            color="#d8e3e1"
            roughness={0.18}
            clearcoat={0.8}
            transparent
            opacity={0.72}
          />
        </mesh>
      ))}

      <Text
        position={[-halfW + 0.35, y + 0.015, halfD - 0.24]}
        rotation={[-Math.PI / 2, 0, 0]}
        fontSize={0.25}
        color={inkColor}
        anchorX="left"
        anchorY="bottom"
      >
        {label}
      </Text>
    </group>
  );
}

/** Builds a centered rounded-rectangle THREE.Shape for crisp floating label pills. */
function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(radius, hw, hh);
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

/** Crisp white rounded pill badge behind 3D node labels so edges never cross through text. */
function LabelPill({
  text,
  fontSize,
  position,
  palette,
  isSelected = false,
}: {
  text: string;
  fontSize: number;
  position: [number, number, number];
  palette: ResolvedPalette;
  isSelected?: boolean;
}) {
  const pillW = Math.max(fontSize * 3.8, text.length * fontSize * 0.55 + fontSize * 1.3);
  const pillH = fontSize * 1.7;
  const pillR = pillH * 0.46;

  const { fillGeom, borderGeom } = useMemo(() => {
    const fillShape = createRoundedRectShape(pillW, pillH, pillR);
    const borderShape = createRoundedRectShape(pillW + 0.045, pillH + 0.045, pillR + 0.02);
    return {
      fillGeom: new THREE.ShapeGeometry(fillShape),
      borderGeom: new THREE.ShapeGeometry(borderShape),
    };
  }, [pillW, pillH, pillR]);

  useEffect(() => {
    return () => {
      fillGeom.dispose();
      borderGeom.dispose();
    };
  }, [fillGeom, borderGeom]);

  return (
    <Billboard position={position}>
      <mesh geometry={borderGeom} position={[0, 0, -0.012]} renderOrder={10}>
        <meshBasicMaterial
          color={isSelected ? palette.ink : palette.rule}
          transparent
          opacity={0.96}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={fillGeom} position={[0, 0, -0.006]} renderOrder={11}>
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.94} toneMapped={false} />
      </mesh>
      <Text
        position={[0, 0, 0.008]}
        renderOrder={12}
        fontSize={fontSize}
        color={palette.ink}
        anchorX="center"
        anchorY="middle"
        fontWeight={isSelected ? 600 : 500}
      >
        {text}
      </Text>
    </Billboard>
  );
}

/** Smooth 3D cylindrical cable with solid slate-blue (+r) or striped vermilion-ivory (-r) material. */
function CableTube({
  start,
  end,
  archHeight,
  radius,
  isNegative,
  color,
  stripedTexture,
  opacity,
  tubularSegments,
  radialSegments,
}: {
  start: [number, number, number];
  end: [number, number, number];
  archHeight: number;
  radius: number;
  isNegative: boolean;
  color: string;
  stripedTexture: THREE.CanvasTexture;
  opacity: number;
  tubularSegments: number;
  radialSegments: number;
}) {
  const geometry = useMemo(() => {
    const p0 = new THREE.Vector3(...start);
    const p2 = new THREE.Vector3(...end);
    const mid = new THREE.Vector3(
      (p0.x + p2.x) * 0.5,
      (p0.y + p2.y) * 0.5 + archHeight,
      (p0.z + p2.z) * 0.5
    );
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
    const geom = new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
    if (isNegative) {
      const length = curve.getLength();
      const repeats = Math.max(4, Math.round(length * 2.5));
      const uv = geom.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setX(i, uv.getX(i) * repeats);
      }
      uv.needsUpdate = true;
    }
    return geom;
  }, [
    start[0],
    start[1],
    start[2],
    end[0],
    end[1],
    end[2],
    archHeight,
    radius,
    isNegative,
    tubularSegments,
    radialSegments,
  ]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh geometry={geometry}>
      <meshPhysicalMaterial
        color={isNegative ? '#ffffff' : color}
        map={isNegative ? stripedTexture : null}
        roughness={0.2}
        metalness={0.04}
        clearcoat={0.9}
        clearcoatRoughness={0.1}
        envMapIntensity={1.15}
        transparent={opacity < 0.99}
        opacity={opacity}
      />
    </mesh>
  );
}

/** Graceful S-curved slender 3D rod linking parent/child nodes across glass tiers. */
function HierarchyRod({
  start,
  end,
  radius,
  color,
  opacity,
  tubularSegments,
}: {
  start: [number, number, number];
  end: [number, number, number];
  radius: number;
  color: string;
  opacity: number;
  tubularSegments: number;
}) {
  const geometry = useMemo(() => {
    const p0 = new THREE.Vector3(...start);
    const p3 = new THREE.Vector3(...end);
    const dy = p3.y - p0.y;
    const p1 = new THREE.Vector3(p0.x, p0.y + dy * 0.42, p0.z);
    const p2 = new THREE.Vector3(p3.x, p3.y - dy * 0.42, p3.z);
    const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
    return new THREE.TubeGeometry(curve, tubularSegments, radius, 6, false);
  }, [start[0], start[1], start[2], end[0], end[1], end[2], radius, tubularSegments]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={color}
        roughness={0.28}
        metalness={0.08}
        transparent
        opacity={opacity}
      />
    </mesh>
  );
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

  const shadowTexture = useMemo(() => createContactShadowTexture(), []);
  const stripedTexture = useMemo(() => createStripedCableTexture(palette.edgeNeg), [palette.edgeNeg]);

  useEffect(() => {
    return () => {
      shadowTexture.dispose();
    };
  }, [shadowTexture]);

  useEffect(() => {
    return () => {
      stripedTexture.dispose();
    };
  }, [stripedTexture]);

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

  const getFacetRadius = (id: string) => 0.17 + ((profile.facets[id]?.percentile ?? 50) / 100) * 0.21;
  const getTraitRadius = (id: string) => 0.27 + ((profile.traits[id]?.percentile ?? 50) / 100) * 0.24;
  const getMetaRadius = (id: string) => 0.35 + ((profile.metaTraits[id]?.percentile ?? 50) / 100) * 0.25;

  const selectedNodeFocus = useMemo<NodeFocusView | null>(() => {
    if (!selectedId) return null;
    const pos = layout.positions[selectedId];
    if (!pos) return null;
    let radius = 0.28;
    if (pos.tier === 'facet') {
      radius = 0.17 + ((profile.facets[selectedId]?.percentile ?? 50) / 100) * 0.21;
    } else if (pos.tier === 'trait') {
      radius = 0.27 + ((profile.traits[selectedId]?.percentile ?? 50) / 100) * 0.24;
    } else if (pos.tier === 'meta') {
      radius = 0.35 + ((profile.metaTraits[selectedId]?.percentile ?? 50) / 100) * 0.25;
    }
    return computeNodeFocusView(pos, radius, isMobile);
  }, [selectedId, layout.positions, profile, isMobile]);

  const tubularSegs = isMobile ? 14 : 20;
  const radialSegs = isMobile ? 7 : 10;

  return (
    <>
      <color attach="background" args={[palette.paper]} />
      <StudioLighting isMobile={isMobile} />
      <ambientLight intensity={0.42} />
      <directionalLight position={[10, 18, 9]} intensity={0.85} color="#ffffff" />
      <directionalLight position={[-10, 8, -8]} intensity={0.35} color="#eef3f8" />

      <CameraRig
        preset={cameraPreset}
        tierFocus={tierFocus}
        presetNonce={presetNonce}
        autoRotate={autoRotate}
        showItemLayer={showItemLayer}
        isMobile={isMobile}
        selectedNodeFocus={selectedNodeFocus}
      />

      {/* Architectural Float-Glass Slabs (top surface sits at layout.tierY.*) */}
      {showItemLayer && (
        <GlassSlab
          y={layout.tierY.item}
          width={layout.slabSize.item[0]}
          depth={layout.slabSize.item[1]}
          label="Item Base · 221 IPIP-NEO Items"
          inkColor={palette.muted}
          lightweight={isMobile}
        />
      )}
      <GlassSlab
        y={layout.tierY.facet}
        width={layout.slabSize.facet[0]}
        depth={layout.slabSize.facet[1]}
        label="Level 1 · 28 Narrow Facets"
        inkColor={palette.muted}
        lightweight={isMobile}
      />
      <GlassSlab
        y={layout.tierY.trait}
        width={layout.slabSize.trait[0]}
        depth={layout.slabSize.trait[1]}
        label="Level 2 · 6 Broad Traits"
        inkColor={palette.muted}
        lightweight={isMobile}
      />
      <GlassSlab
        y={layout.tierY.meta}
        width={layout.slabSize.meta[0]}
        depth={layout.slabSize.meta[1]}
        label="Level 3 · 3 Core Forces"
        inkColor={palette.muted}
        lightweight={isMobile}
      />

      {!isMobile && (
        <ContactShadows
          position={[0, (showItemLayer ? layout.tierY.item : layout.tierY.facet) - 0.35, 0]}
          opacity={0.14}
          scale={22}
          blur={2.8}
          far={12}
          color={palette.ink2}
        />
      )}

      {/* Cross-Tier Vertical Curved Rods: Facets -> Traits */}
      {model.facets.map((f) => {
        const fp = layout.positions[f.id];
        const tp = layout.positions[f.traitId];
        if (!fp || !tp) return null;
        const highlighted = !focusContext || (focusContext.has(f.id) && focusContext.has(f.traitId));
        return (
          <HierarchyRod
            key={`v_f_${f.id}`}
            start={[fp.x, fp.y + getFacetRadius(f.id) * 0.4, fp.z]}
            end={[tp.x, tp.y - 0.08, tp.z]}
            radius={highlighted && focusContext ? 0.022 : 0.014}
            color={highlighted && focusContext ? palette.edgePos : '#7d8e9d'}
            opacity={highlighted ? (focusContext ? 0.72 : 0.25) : 0.06}
            tubularSegments={isMobile ? 10 : 14}
          />
        );
      })}

      {/* Cross-Tier Vertical Curved Rods: Traits -> Meta-Traits */}
      {model.traits.map((t) => {
        const tp = layout.positions[t.id];
        const mp = layout.positions[t.metaTraitId];
        if (!tp || !mp) return null;
        const highlighted = !focusContext || (focusContext.has(t.id) && focusContext.has(t.metaTraitId));
        return (
          <HierarchyRod
            key={`v_t_${t.id}`}
            start={[tp.x, tp.y + getTraitRadius(t.id) * 0.4, tp.z]}
            end={[mp.x, mp.y - 0.08, mp.z]}
            radius={highlighted && focusContext ? 0.028 : 0.018}
            color={highlighted && focusContext ? palette.edgePos : '#7d8e9d'}
            opacity={highlighted ? (focusContext ? 0.78 : 0.32) : 0.08}
            tubularSegments={isMobile ? 10 : 14}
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
          const r = item.isShortForm ? 0.095 : 0.068;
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
                position={[ip.x, ip.y + r, ip.z]}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectNode(item.facetId);
                }}
              >
                <sphereGeometry args={[r, 12, 12]} />
                <meshPhysicalMaterial
                  color={color}
                  roughness={0.18}
                  clearcoat={0.9}
                  transparent
                  opacity={isRel ? 0.9 : 0.16}
                />
              </mesh>
            </group>
          );
        })}

      {/* Level 1 Facet Within-Tier 3D Cylindrical Cables */}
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
        const rA = getFacetRadius(e.source);
        const rB = getFacetRadius(e.target);
        const tubeRadius = Math.max(0.022, Math.min(0.052, Math.abs(e.weight) * 0.14)) * (patternKind ? 1.2 : 1);

        return (
          <CableTube
            key={`fe_${e.source}_${e.target}`}
            start={[a.x, a.y + rA * 0.48, a.z]}
            end={[b.x, b.y + rB * 0.48, b.z]}
            archHeight={0.16 + Math.abs(e.weight) * 0.38}
            radius={tubeRadius}
            isNegative={isNeg}
            color={palette.edgePos}
            stripedTexture={stripedTexture}
            opacity={(isRel ? (patternKind ? 0.98 : 0.88) : 0.14) * tierDimOpacity('facet')}
            tubularSegments={tubularSegs}
            radialSegments={radialSegs}
          />
        );
      })}

      {/* Level 2 Trait Within-Tier 3D Cylindrical Cables */}
      {model.edges.traits.map((e) => {
        if (!shouldShowEdge(e.source, e.target, e.weight, false)) return null;
        const a = layout.positions[e.source];
        const b = layout.positions[e.target];
        if (!a || !b) return null;
        const isRel = !focusContext || e.source === activeFocusId || e.target === activeFocusId;
        const isNeg = e.weight < 0;
        const rA = getTraitRadius(e.source);
        const rB = getTraitRadius(e.target);
        const tubeRadius = Math.max(0.03, Math.min(0.064, Math.abs(e.weight) * 0.12));

        return (
          <CableTube
            key={`te_${e.source}_${e.target}`}
            start={[a.x, a.y + rA * 0.48, a.z]}
            end={[b.x, b.y + rB * 0.48, b.z]}
            archHeight={0.22 + Math.abs(e.weight) * 0.42}
            radius={tubeRadius}
            isNegative={isNeg}
            color={palette.edgePos}
            stripedTexture={stripedTexture}
            opacity={(isRel ? 0.94 : 0.18) * tierDimOpacity('trait')}
            tubularSegments={tubularSegs}
            radialSegments={radialSegs}
          />
        );
      })}

      {/* Level 3 Meta-Trait Within-Tier 3D Cylindrical Cables */}
      {model.edges.metaTraits.map((e) => {
        if (edgeFilter === 'positive' && e.weight < 0) return null;
        if (edgeFilter === 'negative' && e.weight > 0) return null;
        const a = layout.positions[e.source];
        const b = layout.positions[e.target];
        if (!a || !b) return null;
        const isRel = !focusContext || e.source === activeFocusId || e.target === activeFocusId;
        const isNeg = e.weight < 0;
        const rA = getMetaRadius(e.source);
        const rB = getMetaRadius(e.target);

        return (
          <CableTube
            key={`me_${e.source}_${e.target}`}
            start={[a.x, a.y + rA * 0.48, a.z]}
            end={[b.x, b.y + rB * 0.48, b.z]}
            archHeight={0.28}
            radius={Math.max(0.038, Math.abs(e.weight) * 0.1)}
            isNegative={isNeg}
            color={palette.edgePos}
            stripedTexture={stripedTexture}
            opacity={(isRel ? 0.96 : 0.22) * tierDimOpacity('meta')}
            tubularSegments={tubularSegs}
            radialSegments={radialSegs}
          />
        );
      })}

      {/* Level 1: 28 Facet Glossy Enamel Spheres */}
      {model.facets.map((f) => {
        const p = layout.positions[f.id];
        const score = profile.facets[f.id];
        const pct = score?.percentile ?? 50;
        const radius = getFacetRadius(f.id);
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
        const opacity = (isRelated ? 1 : 0.22) * tierDimOpacity('facet');

        return (
          <group key={f.id} position={[p.x, p.y, p.z]}>
            {/* Grounded micro contact shadow disc on glass */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
              <planeGeometry args={[radius * 2.9, radius * 2.9]} />
              <meshBasicMaterial map={shadowTexture} transparent opacity={opacity * 0.85} depthWrite={false} />
            </mesh>

            {/* Enlarged invisible hit-sphere for easy mobile thumb tapping */}
            <mesh
              position={[0, radius, 0]}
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

            <mesh position={[0, radius, 0]}>
              <sphereGeometry args={[radius, isMobile ? 22 : 32, isMobile ? 22 : 32]} />
              <meshPhysicalMaterial
                color={color}
                roughness={0.14}
                metalness={0.04}
                clearcoat={1.0}
                clearcoatRoughness={0.07}
                envMapIntensity={1.25}
                emissive={isSelected || isHovered ? color : '#000000'}
                emissiveIntensity={isSelected || isHovered ? 0.28 : 0}
                transparent={opacity < 0.99}
                opacity={opacity}
              />
            </mesh>

            {isSelected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
                <ringGeometry args={[radius + 0.08, radius + 0.16, 28]} />
                <meshBasicMaterial color={palette.ink} />
              </mesh>
            )}

            {showLabel && (
              <LabelPill
                text={`${label.shortLabel} (${Math.round(pct)}%)`}
                fontSize={0.21}
                position={[0, radius * 2 + 0.34, 0]}
                palette={palette}
                isSelected={isSelected}
              />
            )}
          </group>
        );
      })}

      {/* Level 2: 6 Trait Glossy Enamel Spheres */}
      {model.traits.map((t) => {
        const p = layout.positions[t.id];
        const score = profile.traits[t.id];
        const pct = score?.percentile ?? 50;
        const radius = getTraitRadius(t.id);
        const color = palette.traits[t.id] ?? palette.edgePos;
        const isSelected = selectedId === t.id;
        const isHovered = hoveredId === t.id;
        const isRelated = !focusContext || focusContext.has(t.id);
        const label = getConstructLabel(t.id, t.name);
        const opacity = (isRelated ? 1 : 0.24) * tierDimOpacity('trait');

        return (
          <group key={t.id} position={[p.x, p.y, p.z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
              <planeGeometry args={[radius * 2.9, radius * 2.9]} />
              <meshBasicMaterial map={shadowTexture} transparent opacity={opacity * 0.9} depthWrite={false} />
            </mesh>

            <mesh
              position={[0, radius, 0]}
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

            <mesh position={[0, radius, 0]}>
              <sphereGeometry args={[radius, isMobile ? 24 : 36, isMobile ? 24 : 36]} />
              <meshPhysicalMaterial
                color={color}
                roughness={0.13}
                metalness={0.05}
                clearcoat={1.0}
                clearcoatRoughness={0.06}
                envMapIntensity={1.3}
                emissive={isSelected || isHovered ? color : '#000000'}
                emissiveIntensity={isSelected || isHovered ? 0.28 : 0}
                transparent={opacity < 0.99}
                opacity={opacity}
              />
            </mesh>

            {isSelected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
                <ringGeometry args={[radius + 0.09, radius + 0.18, 28]} />
                <meshBasicMaterial color={palette.ink} />
              </mesh>
            )}

            <LabelPill
              text={`${label.shortLabel} (${Math.round(pct)}%)`}
              fontSize={isMobile ? 0.25 : 0.27}
              position={[0, radius * 2 + 0.38, 0]}
              palette={palette}
              isSelected={isSelected}
            />
          </group>
        );
      })}

      {/* Level 3: 3 Core Force Glossy Enamel Spheres */}
      {model.metaTraits.map((m) => {
        const p = layout.positions[m.id];
        const score = profile.metaTraits[m.id];
        const pct = score?.percentile ?? 50;
        const radius = getMetaRadius(m.id);
        const color = palette.metaTraits[m.id] ?? palette.edgePos;
        const isSelected = selectedId === m.id;
        const isHovered = hoveredId === m.id;
        const isRelated = !focusContext || focusContext.has(m.id);
        const label = getConstructLabel(m.id, m.name);
        const opacity = (isRelated ? 1 : 0.28) * tierDimOpacity('meta');

        return (
          <group key={m.id} position={[p.x, p.y, p.z]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
              <planeGeometry args={[radius * 2.9, radius * 2.9]} />
              <meshBasicMaterial map={shadowTexture} transparent opacity={opacity * 0.92} depthWrite={false} />
            </mesh>

            <mesh
              position={[0, radius, 0]}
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

            <mesh position={[0, radius, 0]}>
              <sphereGeometry args={[radius, isMobile ? 26 : 36, isMobile ? 26 : 36]} />
              <meshPhysicalMaterial
                color={color}
                roughness={0.12}
                metalness={0.05}
                clearcoat={1.0}
                clearcoatRoughness={0.06}
                envMapIntensity={1.35}
                emissive={isSelected || isHovered ? color : '#000000'}
                emissiveIntensity={isSelected || isHovered ? 0.28 : 0}
                transparent={opacity < 0.99}
                opacity={opacity}
              />
            </mesh>

            {/* Subtle metallic collar ring beneath apex spheres */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
              <ringGeometry args={[radius * 0.62, radius * 0.74, 32]} />
              <meshStandardMaterial color="#b4c0ca" metalness={0.6} roughness={0.25} transparent opacity={opacity * 0.65} />
            </mesh>

            {isSelected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}>
                <ringGeometry args={[radius + 0.1, radius + 0.2, 28]} />
                <meshBasicMaterial color={palette.ink} />
              </mesh>
            )}

            <LabelPill
              text={`${label.consumerName} (${Math.round(pct)}%)`}
              fontSize={isMobile ? 0.25 : 0.26}
              position={[0, radius * 2 + (m.id === 'm_1' ? 0.56 : 0.36), 0]}
              palette={palette}
              isSelected={isSelected}
            />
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
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
        camera={{ position: CAMERA_PRESETS.iso.pos, fov: 42, near: 0.1, far: 120 }}
        onPointerMissed={() => sceneProps.onSelectNode(null)}
        style={{ width: '100%', height: '100%', touchAction: 'none' }}
      >
        <TowerScene {...sceneProps} />
      </Canvas>
    </WebGLErrorBoundary>
  );
}
