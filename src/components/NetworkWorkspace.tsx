import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Eye, Layers, RotateCw, Sparkles, Tag } from 'lucide-react';
import type { ProfileResult, TgaModel } from '../types/tga';
import { getResolvedPalette } from '../theme/palette';
import { computeTowerLayout } from '../viz/layout3d';
import { buildProfileSvg } from '../viz/svgExport';
import { Tower3D, type CameraPreset, type EdgeFilterMode } from './Tower3D';
import { InspectorPanel } from './InspectorPanel';

interface NetworkWorkspaceProps {
  model: TgaModel;
  profile: ProfileResult;
  answers: Record<string, number>;
  activeDemoId: string | null;
  demoPersonas: Array<{ id: string; label: string }>;
  onSelectDemo: (demoId: string) => void;
  onUpgradeToFull: () => void;
  onOpenAiTab: () => void;
  onOpenStudio: (snapshotDataUrl: string) => void;
}

export function NetworkWorkspace({
  model,
  profile,
  answers,
  activeDemoId,
  demoPersonas,
  onSelectDemo,
  onUpgradeToFull,
  onOpenAiTab,
  onOpenStudio,
}: NetworkWorkspaceProps) {
  const palette = useMemo(() => getResolvedPalette(), []);
  const layout = useMemo(() => computeTowerLayout(model), [model]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [showItemLayer, setShowItemLayer] = useState<boolean>(false);
  const [showAllFacetLabels, setShowAllFacetLabels] = useState<boolean>(false);
  const [edgeFilter, setEdgeFilter] = useState<EdgeFilterMode>('all');
  const [minEdgeWeight, setMinEdgeWeight] = useState<number>(0.06);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [presetNonce, setPresetNonce] = useState<number>(0);

  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) setAutoRotate(false);
  }, []);

  const handleCanvasReady = useCallback((canvas: HTMLCanvasElement) => {
    webglCanvasRef.current = canvas;
  }, []);

  const capturePngDataUrl = useCallback((): string | null => {
    const src = webglCanvasRef.current;
    if (!src) return null;
    // Composite WebGL frame with clean legend header onto a 2D canvas
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const ctx = out.getContext('2d');
    if (!ctx) return src.toDataURL('image/png');
    ctx.drawImage(src, 0, 0);
    ctx.fillStyle = palette.ink;
    ctx.font = '500 22px "Funnel Display", sans-serif';
    ctx.fillText('TGA Personality Atlas', 32, 42);
    ctx.fillStyle = palette.muted;
    ctx.font = '400 14px "Funnel Sans", sans-serif';
    ctx.fillText(
      `Samo et al. (2025) · N = 149,337 · ${profile.mode === 'full' ? 'Precision 221-item' : 'Quick 84-item'}`,
      32,
      66
    );
    return out.toDataURL('image/png');
  }, [palette, profile.mode]);

  const handleDownloadPng = () => {
    const dataUrl = capturePngDataUrl();
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.download = 'tga-personality-tower.png';
    link.href = dataUrl;
    link.click();
  };

  const handleDownloadSvg = () => {
    const svg = buildProfileSvg(model, profile, layout, palette);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = 'tga-personality-atlas.svg';
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenNanoStudio = () => {
    const dataUrl = capturePngDataUrl() ?? '';
    onOpenStudio(dataUrl);
  };

  const activeDemoLabel = activeDemoId
    ? (demoPersonas.find((d) => d.id === activeDemoId)?.label ?? null)
    : null;

  return (
    <section className="workspace-layout" aria-label="3D Taxonomic Graph Workspace">
      <div className="canvas-stage">
        <div className="canvas-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`chip ${!showItemLayer ? 'is-active' : ''}`}
              onClick={() => setShowItemLayer(false)}
            >
              <Layers size={14} />
              <span>3-Tier Explorer (28→6→3)</span>
            </button>
            <button
              type="button"
              className={`chip ${showItemLayer ? 'is-active' : ''}`}
              onClick={() => setShowItemLayer(true)}
            >
              <Eye size={14} />
              <span>Paper-Faithful (+221 Items)</span>
            </button>

            <button
              type="button"
              className={`chip ${showAllFacetLabels ? 'is-active' : ''}`}
              onClick={() => setShowAllFacetLabels((v) => !v)}
            >
              <Tag size={14} />
              <span>Facet Labels</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {(['iso', 'top', 'side'] as CameraPreset[]).map((preset) => (
              <button
                key={preset}
                type="button"
                className={`chip ${cameraPreset === preset ? 'is-active' : ''}`}
                onClick={() => {
                  setCameraPreset(preset);
                  setPresetNonce((n) => n + 1);
                }}
              >
                {preset === 'iso' ? 'Isometric' : preset === 'top' ? 'Top-Down' : 'Side Profile'}
              </button>
            ))}
            <button
              type="button"
              className={`chip ${autoRotate ? 'is-active' : ''}`}
              onClick={() => setAutoRotate((v) => !v)}
              title="Toggle gentle rotation"
            >
              <RotateCw size={14} />
              <span>Orbit</span>
            </button>
          </div>
        </div>

        {/* Second slim filter + export bar */}
        <div
          style={{
            padding: '8px var(--space-md)',
            borderBottom: 'var(--rule-hair) solid var(--color-rule)',
            backgroundColor: 'var(--color-paper-2)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {(
              [
                ['all', 'All Edges'],
                ['positive', 'Positive (Green)'],
                ['negative', 'Negative (Red)'],
                ['patterns', 'Synergies & Tensions'],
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

            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--text-xs)', color: 'var(--color-ink-2)', marginLeft: '4px' }}>
              <span>Min |r|</span>
              <input
                type="range"
                min={0.01}
                max={0.22}
                step={0.01}
                value={minEdgeWeight}
                onChange={(e) => setMinEdgeWeight(Number(e.target.value))}
                style={{ width: '78px' }}
              />
              <span className="tabular">{minEdgeWeight.toFixed(2)}</span>
            </label>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {activeDemoId && (
              <select
                aria-label="Switch demo persona"
                className="field-select"
                style={{ width: 'auto', minHeight: '34px', padding: '0 10px' }}
                value={activeDemoId}
                onChange={(e) => onSelectDemo(e.target.value)}
              >
                {demoPersonas.map((d) => (
                  <option key={d.id} value={d.id}>
                    Demo: {d.label}
                  </option>
                ))}
              </select>
            )}
            <button type="button" className="btn btn-quiet" onClick={handleDownloadPng}>
              <Download size={14} />
              <span>3D PNG</span>
            </button>
            <button type="button" className="btn btn-quiet" onClick={handleDownloadSvg}>
              <Download size={14} />
              <span>SVG</span>
            </button>
            <button type="button" className="btn btn-primary" style={{ minHeight: '34px', padding: '0 14px' }} onClick={handleOpenNanoStudio}>
              <Sparkles size={14} />
              <span>Nano Banana 3 Studio</span>
            </button>
          </div>
        </div>

        <div className="canvas-viewport">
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
            presetNonce={presetNonce}
            onSelectNode={setSelectedId}
            onHoverNode={setHoveredId}
            onCanvasReady={handleCanvasReady}
          />
        </div>

        <div className="canvas-legend-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span className="legend-swatch is-pos" />
              <span>Positive partial corr</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span className="legend-swatch is-neg" />
              <span>Negative partial corr</span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span className="legend-swatch is-ten" />
              <span>Personal tension</span>
            </span>
          </div>
          <span>Drag to rotate, scroll to zoom, click any sphere to isolate its vertical lineage.</span>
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
        onOpenAiTab={onOpenAiTab}
      />
    </section>
  );
}
