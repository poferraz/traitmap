import { ArrowLeft, ArrowUpRight, Copy, Download, Info, RotateCcw, Sparkles } from 'lucide-react';
import { getAxisInkVar, getAxisSoftVar, getConstructLabel } from '../data/labels';
import { formatPatternInsight, formatPercentileStanding } from '../engine/insights';
import { formatOrdinal } from '../engine/scoring';
import type { ProfileResult, TgaModel } from '../types/tga';

interface ResultsSummaryViewProps {
  model: TgaModel;
  profile: ProfileResult;
  activeDemoLabel: string | null;
  toastMessage: string | null;
  onBackToMap: () => void;
  onInspectNode: (id: string) => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  onCopySummary: () => void;
  onUpgradeToFull: () => void;
  onOpenAiTab: () => void;
  onEraseData: () => void;
}

export function ResultsSummaryView({
  model,
  profile,
  activeDemoLabel,
  toastMessage,
  onBackToMap,
  onInspectNode,
  onExportPng,
  onExportSvg,
  onCopySummary,
  onUpgradeToFull,
  onOpenAiTab,
  onEraseData,
}: ResultsSummaryViewProps) {
  const modeCopy =
    profile.mode === 'full'
      ? `Precision ${profile.answeredCount}-item local profile`
      : `Quick ${profile.answeredCount}-item local profile`;

  return (
    <section className="summary-wrap" aria-labelledby="summary-heading">
      {toastMessage && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="atlas-card summary-hero">
        <div className="inspector-nav-row">
          <button type="button" className="btn btn-quiet" onClick={onBackToMap}>
            <ArrowLeft size={15} />
            <span>3D Network Map</span>
          </button>
          <span className="tga-badge">ATLAS PROFILE</span>
        </div>

        <h1 id="summary-heading" className="display-head" style={{ fontSize: 'var(--text-3xl)' }}>
          {activeDemoLabel ? `${activeDemoLabel} — TraitMap` : 'Your TraitMap'}
        </h1>
        <p className="summary-lead">
          {modeCopy} calibrated against {model.meta.sampleSize.toLocaleString()} respondents from Vanderbilt&apos;s Taxonomic Graph Analysis (Samo et al., 2025).
        </p>

        {/* 3 Core Force Scorecards */}
        <div className="force-grid">
          {model.metaTraits.map((m) => {
            const label = getConstructLabel(m.id, m.name);
            const sc = profile.metaTraits[m.id];
            const standing = formatPercentileStanding(sc.percentile, model.meta.sampleSize);
            return (
              <button
                key={m.id}
                type="button"
                className="force-card"
                style={{
                  backgroundColor: getAxisSoftVar(m.id),
                  color: getAxisInkVar(m.id),
                }}
                onClick={() => onInspectNode(m.id)}
              >
                <div className="force-card-top">
                  <span className="force-card-name">{label.consumerName}</span>
                  <span className="tabular force-card-pct">{formatOrdinal(sc.percentile)}</span>
                </div>
                <div className="force-card-meta">
                  <span className="tga-badge-on-soft">{label.academicBadge}</span>
                  <span className="force-card-band">{standing.bandLabel}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6 Broad Traits Breakdown */}
      <div className="atlas-card summary-section">
        <div className="section-eyebrow">Level 2 · 6 Broad Dimensions</div>
        <h2 className="display-head" style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-md)' }}>
          Where your core tendencies sit
        </h2>
        <div className="trait-summary-grid">
          {model.traits.map((t) => {
            const label = getConstructLabel(t.id, t.name);
            const sc = profile.traits[t.id];
            return (
              <button key={t.id} type="button" className="atlas-well trait-summary-item" onClick={() => onInspectNode(t.id)}>
                <div className="bar-row-head">
                  <span>
                    <strong style={{ fontWeight: 600 }}>{label.consumerName}</strong>{' '}
                    <span className="tga-mini-inline">{label.academicBadge}</span>
                  </span>
                  <span className="tabular" style={{ fontWeight: 600 }}>
                    {formatOrdinal(sc.percentile)}
                  </span>
                </div>
                <div className="score-bar-track">
                  <div
                    className="score-bar-fill"
                    style={{
                      backgroundColor: `var(--color-trait-${t.number})`,
                      transform: `scaleX(${Math.max(0.03, sc.percentile / 100)})`,
                    }}
                  />
                </div>
                <div className="trait-summary-desc">{t.plainSummary}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Standout Tensions & Couplings */}
      <div className="atlas-card summary-section">
        <div className="section-eyebrow">Key Couplings</div>
        <h2 className="display-head" style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-md)' }}>
          Standout Tensions &amp; Synergies
        </h2>

        {profile.patterns.length === 0 ? (
          <p className="inspector-prose">
            Your facets stay balanced near population norms without extreme opposing pulls.
          </p>
        ) : (
          <div className="coupling-grid">
            {profile.patterns.slice(0, 4).map((p) => {
              const info = formatPatternInsight(p);
              const isPos = p.edgeWeight >= 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  className="atlas-well coupling-card"
                  onClick={() => onInspectNode(p.sourceId)}
                >
                  <div className="coupling-head">
                    <span className="coupling-title">{info.title}</span>
                    <span
                      className={`coupling-r tabular ${isPos ? 'is-pos' : 'is-neg'}`}
                    >
                      {info.rFormatted}
                    </span>
                  </div>
                  <div className="coupling-meta">
                    <span className={isPos ? 'legend-swatch-solid' : 'legend-swatch-dashed'} />
                    <span>{info.relationTag}</span>
                    <span className="tga-mini-inline">· {info.badgeText}</span>
                  </div>
                  <p className="coupling-desc">{info.summary}</p>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Non-Clinical Notice + Export Actions */}
      <div className="atlas-card summary-section">
        <div className="non-clinical-notice" role="note">
          <Info size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <strong>Non-Clinical Notice:</strong> TraitMap is an educational self-reflection tool based on Vanderbilt&apos;s 2025 network taxonomy. Scores are calculated locally in your browser and are not a medical or psychological diagnosis.
          </div>
        </div>

        <div className="summary-actions">
          <button type="button" className="btn btn-primary btn-cta-lg" onClick={onExportPng}>
            <Download size={16} />
            <span>Export PNG / Atlas Snapshot</span>
          </button>

          <div className="summary-secondary-row">
            <button type="button" className="btn btn-secondary" onClick={onExportSvg}>
              <Download size={15} />
              <span>Export SVG</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={onCopySummary}>
              <Copy size={15} />
              <span>Copy Shareable Summary</span>
            </button>
          </div>

          <div className="summary-tertiary-row">
            {profile.mode === 'short' && !activeDemoLabel && (
              <button type="button" className="chip" onClick={onUpgradeToFull}>
                <ArrowUpRight size={14} />
                <span>Upgrade to Full 221 Items</span>
              </button>
            )}
            <button type="button" className="chip" onClick={onOpenAiTab}>
              <Sparkles size={14} />
              <span>AI Reflection (BYOK)</span>
            </button>
            <button type="button" className="btn btn-quiet" onClick={onEraseData}>
              <RotateCcw size={14} />
              <span>Retake / Erase Local Data</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
