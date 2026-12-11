import { useCallback, useEffect, useMemo, useState } from 'react';
import { Copy, Download, Eye, RotateCw, Sparkles, Tag } from 'lucide-react';
import { getConstructLabel } from '../data/labels';
import { getResolvedPalette } from '../theme/palette';
import { computeTowerLayout } from '../viz/layout3d';
import type { ProfileResult, TgaModel } from '../types/tga';
import { InspectorPanel } from './InspectorPanel';
import { NetworkMap2D } from './NetworkMap2D';
import { Tower3D, type CameraPreset, type EdgeFilterMode, type TierFocus } from './Tower3D';

interface NetworkWorkspaceProps {
  model: TgaModel;
  profile: ProfileResult;
  answers: Record<string, number>;
  activeDemoId: string | null;
  demoPersonas: Array<{ id: string; label: string }>;
  onSelectDemo: (demoId: string) => void;
  onUpgradeToFull: () => void;
  onOpenSummary: () => void;
  onOpenAiTab: () => void;
  onOpenStudio: (snapshotDataUrl: string) => void;
  onExportPng: (webglCanvas: HTMLCanvasElement | null) => void;
  onExportSvg: () => void;
  onCopySummary: () => void;
  onWebglCanvasChange?: (canvas: HTMLCanvasElement | null) => void;
}

export function NetworkWorkspace({
  model,
  profile,
  answers,
  activeDemoId,
  demoPersonas,
  onSelectDemo,
  onUpgradeToFull,
  onOpenSummary,
  onOpenAiTab,
  onOpenStudio,
  onExportPng,
  onExportSvg,
  onCopySummary,
  onWebglCanvasChange,
}: NetworkWorkspaceProps) {
  const palette = useMemo(() => getResolvedPalette(), []);
  const layout = useMemo(() => computeTowerLayout(model), [model]);

  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [tierFocus, setTierFocus] = useState<TierFocus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showItemLayer, setShowItemLayer] = useState<boolean>(false);
  const [showAllFacetLabels, setShowAllFacetLabels] = useState<boolean>(false);
  const [edgeFilter, setEdgeFilter] = useState<EdgeFilterMode>('all');
  const [minEdgeWeight, setMinEdgeWeight] = useState<number>(0.06);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [presetNonce, setPresetNonce] = useState<number>(0);
  const [webglCanvas, setWebglCanvas] = useState<HTMLCanvasElement | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) setAutoRotate(false);
  }, []);

  const handleCanvasReady = useCallback(
    (canvas: HTMLCanvasElement) => {
      setWebglCanvas(canvas);
      onWebglCanvasChange?.(canvas);
    },
    [onWebglCanvasChange]
  );

  const activeDemoLabel = activeDemoId
    ? (demoPersonas.find((d) => d.id === activeDemoId)?.label ?? null)
    : null;

  // Quick-tap chips for mobile/desktop tier exploration
  const quickTierChips = useMemo(() => {
    if (tierFocus === 'meta') {
      return model.metaTraits.map((m) => ({
        id: m.id,
        label: getConstructLabel(m.id, m.name).consumerName,
        pct: Math.round(profile.metaTraits[m.id]?.percentile ?? 50),
      }));
    }
    if (tierFocus === 'facet') {
      return model.facets
        .map((f) => ({
          id: f.id,
          label: getConstructLabel(f.id, f.name).shortLabel,
          pct: Math.round(profile.facets[f.id]?.percentile ?? 50),
        }))
        .sort((a, b) => Math.abs(b.pct - 50) - Math.abs(a.pct - 50))
        .slice(0, 12);
    }
    return model.traits.map((t) => ({
      id: t.id,
      label: getConstructLabel(t.id, t.name).shortLabel,
      pct: Math.round(profile.traits[t.id]?.percentile ?? 50),
    }));
  }, [tierFocus, model, profile]);

  const handleSelectTier = (nextTier: TierFocus) => {
    setTierFocus(nextTier);
    setPresetNonce((n) => n + 1);
  };

  const fallback2DElement = (
    <NetworkMap2D
      model={model}
      profile={profile}
      palette={palette}
      selectedId={selectedId}
      tierFocus={tierFocus}
      edgeFilter={edgeFilter}
      minEdgeWeight={minEdgeWeight}
      onSelectNode={setSelectedId}
    />
  );

  return (
    <section className="workspace-layout" aria-label="Interactive TGA Personality Network">
      <div className="atlas-card canvas-stage">
        {/* Clean Single-Row Controls Header */}
        <div className="canvas-toolbar">
          <div className="toolbar-group">
            {/* 3D | 2D Toggle (3D Default) */}
            <div className="segmented-mini" role="group" aria-label="Visualization renderer">
              <button
                type="button"
                className={`seg-btn ${viewMode === '3d' ? 'is-active' : ''}`}
                onClick={() => setViewMode('3d')}
              >
                3D Tower
              </button>
              <button
                type="button"
                className={`seg-btn ${viewMode === '2d' ? 'is-active' : ''}`}
                onClick={() => setViewMode('2d')}
              >
                2D Atlas
              </button>
            </div>

            {/* Camera-Fly Tier Switcher */}
            <div className="segmented-mini tier-switcher" role="group" aria-label="Focus hierarchy tier">
              {(
                [
                  ['all', 'All Tiers'],
                  ['meta', '3 Forces'],
                  ['trait', '6 Traits'],
                  ['facet', '28 Facets'],
                ] as Array<[TierFocus, string]>
              ).map(([key, text]) => (
                <button
                  key={key}
                  type="button"
                  className={`seg-btn ${tierFocus === key ? 'is-active' : ''}`}
                  onClick={() => handleSelectTier(key)}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>

          <div className="toolbar-group">
            {viewMode === '3d' && (
              <>
                {(['iso', 'top', 'side'] as CameraPreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`chip ${tierFocus === 'all' && cameraPreset === preset ? 'is-active' : ''}`}
                    onClick={() => {
                      setTierFocus('all');
                      setCameraPreset(preset);
                      setPresetNonce((n) => n + 1);
                    }}
                  >
                    {preset === 'iso' ? 'Iso' : preset === 'top' ? 'Top' : 'Side'}
                  </button>
                ))}
                <button
                  type="button"
                  className={`chip ${autoRotate ? 'is-active' : ''}`}
                  onClick={() => setAutoRotate((v) => !v)}
                  title="Toggle gentle rotation"
                >
                  <RotateCw size={13} />
                  <span className="hide-mobile">Orbit</span>
                </button>
                <button
                  type="button"
                  className={`chip hide-mobile ${showItemLayer ? 'is-active' : ''}`}
                  onClick={() => setShowItemLayer((v) => !v)}
                >
                  <Eye size={13} />
                  <span>+221 Items</span>
                </button>
                <button
                  type="button"
                  className={`chip hide-mobile ${showAllFacetLabels ? 'is-active' : ''}`}
                  onClick={() => setShowAllFacetLabels((v) => !v)}
                >
                  <Tag size={13} />
                  <span>Facet Labels</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Edge Filter & Demo Switcher Bar */}
        <div className="canvas-subbar">
          <div className="toolbar-group">
            {(
              [
                ['all', 'All Links'],
                ['positive', 'Concordant (+)'],
                ['negative', 'Antagonistic (−)'],
                ['patterns', 'Tensions'],
              ] as Array<[EdgeFilterMode, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`chip ${edgeFilter === key ? 'is-active' : ''}`}
                onClick={() => setEdgeFilter(key)}
              >
                {label}
              </button>
            ))}

            <label className="threshold-control hide-mobile">
              <span>Min |r|</span>
              <input
                type="range"
                min={0.01}
                max={0.22}
                step={0.01}
                value={minEdgeWeight}
                onChange={(e) => setMinEdgeWeight(Number(e.target.value))}
              />
              <span className="tabular">{minEdgeWeight.toFixed(2)}</span>
            </label>
          </div>

          <div className="toolbar-group">
            {activeDemoId && (
              <select
                aria-label="Switch sample persona"
                className="field-select compact-select"
                value={activeDemoId}
                onChange={(e) => onSelectDemo(e.target.value)}
              >
                {demoPersonas.map((d) => (
                  <option key={d.id} value={d.id}>
                    Sample: {d.label}
                  </option>
                ))}
              </select>
            )}
            <button type="button" className="btn btn-quiet hide-mobile" onClick={() => onExportPng(webglCanvas)}>
              <Download size={14} />
              <span>PNG</span>
            </button>
            <button type="button" className="btn btn-quiet hide-mobile" onClick={onExportSvg}>
              <Download size={14} />
              <span>SVG</span>
            </button>
            <button type="button" className="btn btn-quiet hide-mobile" onClick={onCopySummary}>
              <Copy size={14} />
              <span>Copy</span>
            </button>
            <button
              type="button"
              className="chip hide-mobile"
              onClick={() => onOpenStudio(webglCanvas?.toDataURL('image/png') ?? '')}
            >
              <Sparkles size={13} />
              <span>AI Poster</span>
            </button>
          </div>
        </div>

        {/* Interactive 3D Tower (Default) or 2D Atlas */}
        <div className="canvas-viewport">
          {viewMode === '3d' ? (
            <Tower3D
              model={model}
              profile={profile}
              layout={layout}
              palette={palette}
              selectedId={selectedId}
              hoveredId={hoveredId}
              showItemLayer={showItemLayer}
              showAllFacetLabels={showAllFacetLabels}
              edgeFilter={edgeFilter}
              minEdgeWeight={minEdgeWeight}
              autoRotate={autoRotate}
              cameraPreset={cameraPreset}
              tierFocus={tierFocus}
              presetNonce={presetNonce}
              isMobile={isMobile}
              onSelectNode={setSelectedId}
              onHoverNode={setHoveredId}
              onCanvasReady={handleCanvasReady}
              fallback2D={fallback2DElement}
            />
          ) : (
            fallback2DElement
          )}
          {viewMode === '3d' && (
            <div className="canvas-orbit-hint">
              {selectedId
                ? isMobile
                  ? 'Node focused · Pinch to zoom closer · Tap background to reset'
                  : 'Node focused · Scroll to zoom closer · Click empty space to reset'
                : isMobile
                  ? 'Drag 3D tower to orbit · Tap node or chip below'
                  : 'Drag to orbit · Scroll to zoom · Click any sphere to zoom in'}
            </div>
          )}
        </div>

        {/* Scrollable Quick-Tap Node Strip (Ideal for 375px thumb selection) */}
        <div className="quick-node-strip" aria-label="Quick node selector">
          {quickTierChips.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`chip ${selectedId === item.id ? 'is-active' : ''}`}
              onClick={() => setSelectedId(selectedId === item.id ? null : item.id)}
            >
              <span>{item.label}</span>
              <span className="tabular">{item.pct}%</span>
            </button>
          ))}
        </div>

        {/* Colorblind-Safe Legend Footer */}
        <div className="canvas-legend-bar">
          <div className="edge-legend-inline">
            <span className="edge-legend-item">
              <span className="legend-swatch-solid" />
              <span>Concordant (+r)</span>
            </span>
            <span className="edge-legend-item">
              <span className="legend-swatch-dashed" />
              <span>Antagonistic (−r)</span>
            </span>
          </div>
          <span className="muted-inline">Node size = empirical percentile (N = 149,337)</span>
        </div>
      </div>

      <InspectorPanel
        model={model}
        profile={profile}
        answers={answers}
        selectedId={selectedId}
        activeDemoLabel={activeDemoLabel}
        onSelectNode={setSelectedId}
        onUpgradeToFull={onUpgradeToFull}
        onOpenSummary={onOpenSummary}
        onOpenAiTab={onOpenAiTab}
        onExportPng={() => onExportPng(webglCanvas)}
        onExportSvg={onExportSvg}
        onCopySummary={onCopySummary}
      />
    </section>
  );
}
