import { useState } from 'react';
import { Download, KeyRound, Layers, Sparkles, Wand2, X } from 'lucide-react';
import type { ProfileResult, TgaModel } from '../types/tga';
import {
  generateLayeredProfilePoster,
  generateTransparentEmblem,
  upscaleTowerSnapshot,
} from '../ai/nanoBanana';

interface StudioPosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  geminiApiKey: string;
  snapshotDataUrl: string;
  model: TgaModel;
  profile: ProfileResult;
  onOpenByok: () => void;
}

export function StudioPosterModal({
  isOpen,
  onClose,
  geminiApiKey,
  snapshotDataUrl,
  model,
  profile,
  onOpenByok,
}: StudioPosterModalProps) {
  const [busyTask, setBusyTask] = useState<'upscale' | 'svg' | 'emblem' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [upscaledPng, setUpscaledPng] = useState<string | null>(null);
  const [layeredSvgUrl, setLayeredSvgUrl] = useState<string | null>(null);
  const [layeredPreviewPng, setLayeredPreviewPng] = useState<string | null>(null);
  const [emblemPng, setEmblemPng] = useState<string | null>(null);

  if (!isOpen) return null;

  const hasGeminiKey = geminiApiKey.trim().length > 0;

  const runUpscale = async () => {
    if (!snapshotDataUrl) {
      setError('No 3D snapshot captured yet. Open the 3D Network first.');
      return;
    }
    setBusyTask('upscale');
    setError(null);
    try {
      const res = await upscaleTowerSnapshot(geminiApiKey, snapshotDataUrl);
      setUpscaledPng(res.pngDataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : '4K upscale failed.');
    } finally {
      setBusyTask(null);
    }
  };

  const runLayeredSvg = async () => {
    setBusyTask('svg');
    setError(null);
    try {
      const res = await generateLayeredProfilePoster(geminiApiKey, profile, model);
      setLayeredSvgUrl(res.svgDataUrl);
      setLayeredPreviewPng(res.previewPngDataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Layered SVG generation failed.');
    } finally {
      setBusyTask(null);
    }
  };

  const runEmblem = async () => {
    setBusyTask('emblem');
    setError(null);
    try {
      const res = await generateTransparentEmblem(geminiApiKey, profile, model);
      setEmblemPng(res.pngDataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transparent emblem generation failed.');
    } finally {
      setBusyTask(null);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="studio-title">
      <div className="modal-panel" style={{ maxWidth: '820px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
            <Sparkles size={18} style={{ color: 'var(--color-accent)' }} />
            <h2 id="studio-title" className="display-head" style={{ fontSize: 'var(--text-xl)' }}>
              Nano Banana 3 Studio (v1beta)
            </h2>
          </div>
          <button type="button" className="btn btn-quiet" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', lineHeight: 1.55, marginTop: 0 }}>
          Uses <code>gemini-nano-banana-3</code> via your Gemini BYOK key (paid tier required) to produce 4K upscaled
          tower prints, editable layered SVGs, and alpha-transparent glass emblems. Standard deterministic PNG and SVG
          exports remain free in the toolbar without any key.
        </p>

        {!hasGeminiKey && (
          <div
            className="clear-well"
            style={{
              padding: 'var(--space-md)',
              marginBottom: 'var(--space-md)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 'var(--space-sm)',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink)' }}>
              Add a paid-tier Google Gemini API key in BYOK Settings to run Nano Banana 3 studio renders.
            </span>
            <button type="button" className="btn btn-primary" onClick={onOpenByok}>
              <KeyRound size={15} />
              <span>Configure Gemini Key</span>
            </button>
          </div>
        )}

        <div style={{ display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap', marginBottom: 'var(--space-md)' }}>
          <button type="button" className="btn btn-primary" disabled={!hasGeminiKey || busyTask !== null} onClick={runUpscale}>
            <Wand2 size={15} />
            <span>{busyTask === 'upscale' ? 'Upscaling to 4K...' : '4K Print Upscale (3D View)'}</span>
          </button>
          <button type="button" className="btn btn-secondary" disabled={!hasGeminiKey || busyTask !== null} onClick={runLayeredSvg}>
            <Layers size={15} />
            <span>{busyTask === 'svg' ? 'Generating Layered SVG...' : 'Editable Layered SVG Poster'}</span>
          </button>
          <button type="button" className="btn btn-secondary" disabled={!hasGeminiKey || busyTask !== null} onClick={runEmblem}>
            <Sparkles size={15} />
            <span>{busyTask === 'emblem' ? 'Rendering Emblem...' : 'Transparent 2K Emblem'}</span>
          </button>
        </div>

        {error && (
          <div className="clear-well" style={{ padding: 'var(--space-sm)', marginBottom: 'var(--space-md)', color: 'var(--color-error)', fontSize: 'var(--text-sm)' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-md)' }}>
          {snapshotDataUrl && (
            <div className="clear-well" style={{ padding: 'var(--space-sm)' }}>
              <div style={{ fontSize: 'var(--text-xs)', fontWeight: 500, marginBottom: '6px' }}>Source 3D Capture</div>
              <img src={snapshotDataUrl} alt="Captured 3D TGA Tower" style={{ width: '100%', borderRadius: 'var(--radius-inner)' }} />
            </div>
          )}

          {upscaledPng && (
            <div className="clear-well" style={{ padding: 'var(--space-sm)' }}>
              <div style={{ fontSize: 'var(--text-xs)', fontWeight: 500, marginBottom: '6px' }}>4K Print Upscale</div>
              <img src={upscaledPng} alt="4K Upscaled Tower" style={{ width: '100%', borderRadius: 'var(--radius-inner)' }} />
              <a className="btn btn-secondary" style={{ width: '100%', marginTop: '8px' }} href={upscaledPng} download="tga-tower-4k.png">
                <Download size={14} />
                <span>Download 4K PNG</span>
              </a>
            </div>
          )}

          {layeredSvgUrl && (
            <div className="clear-well" style={{ padding: 'var(--space-sm)' }}>
              <div style={{ fontSize: 'var(--text-xs)', fontWeight: 500, marginBottom: '6px' }}>Layered Poster SVG</div>
              <img src={layeredPreviewPng ?? layeredSvgUrl} alt="Layered SVG Poster Preview" style={{ width: '100%', borderRadius: 'var(--radius-inner)' }} />
              <a className="btn btn-secondary" style={{ width: '100%', marginTop: '8px' }} href={layeredSvgUrl} download="tga-poster-layered.svg">
                <Download size={14} />
                <span>Download Layered SVG</span>
              </a>
            </div>
          )}

          {emblemPng && (
            <div className="clear-well" style={{ padding: 'var(--space-sm)' }}>
              <div style={{ fontSize: 'var(--text-xs)', fontWeight: 500, marginBottom: '6px' }}>Transparent 2K Emblem</div>
              <img src={emblemPng} alt="Transparent Glass Emblem" style={{ width: '100%', borderRadius: 'var(--radius-inner)' }} />
              <a className="btn btn-secondary" style={{ width: '100%', marginTop: '8px' }} href={emblemPng} download="tga-emblem-transparent.png">
                <Download size={14} />
                <span>Download Transparent PNG</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
