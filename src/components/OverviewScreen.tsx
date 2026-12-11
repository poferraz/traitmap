import { useState } from 'react';
import { ArrowRight, ChevronsDownUp, ChevronsUpDown, Compass, Play, RotateCcw, ShieldCheck } from 'lucide-react';
import { getConstructLabel } from '../data/labels';
import type { AssessmentMode, TgaModel } from '../types/tga';

interface OverviewScreenProps {
  model: TgaModel;
  savedAnsweredCount: number;
  savedMode: AssessmentMode;
  activeDemoName: string | null;
  demoPersonas: Array<{ id: string; label: string; summary: string }>;
  onStartAssessment: (mode: AssessmentMode, resetExisting: boolean) => void;
  onResumeAssessment: () => void;
  onSelectDemo: (demoId: string) => void;
  onOpenExistingMap: () => void;
}

export function OverviewScreen({
  model,
  savedAnsweredCount,
  savedMode,
  activeDemoName,
  demoPersonas,
  onStartAssessment,
  onResumeAssessment,
  onSelectDemo,
  onOpenExistingMap,
}: OverviewScreenProps) {
  const [expandedTraits, setExpandedTraits] = useState(false);

  const targetTotal = savedMode === 'full' ? model.meta.fullFormItems : model.meta.shortFormItems;
  const hasSavedProgress = savedAnsweredCount > 0 && !activeDemoName;

  return (
    <section className="landing-grid" aria-labelledby="overview-heading">
      {/* Primary Landing Hook & CTA */}
      <div className="atlas-card landing-hero">
        <div className="eyebrow-row">
          <span className="eyebrow-pill">Vanderbilt TGA · 2025</span>
          <span className="eyebrow-meta tabular">N = {model.meta.sampleSize.toLocaleString()}</span>
        </div>

        <h1 id="overview-heading" className="display-head landing-title">
          Map your personality as a living trait network.
        </h1>

        <p className="landing-lead">
          See how your 28 everyday tendencies reinforce or counterbalance one another across 6 broad traits and 3 core forces—calculated privately on your device, with zero rigid four-letter boxes.
        </p>

        {/* Resume Banner (only when local answers exist) */}
        {hasSavedProgress && (
          <div className="atlas-well resume-banner">
            <div>
              <div className="resume-title">
                Saved progress ({savedAnsweredCount} of {targetTotal} items answered)
              </div>
              <div className="resume-sub">
                Stored only in your browser. Continue where you left off or inspect your current 3D map.
              </div>
            </div>
            <div className="resume-actions">
              <button type="button" className="btn btn-primary" onClick={onResumeAssessment}>
                <span>Resume ({savedAnsweredCount}/{targetTotal})</span>
                <ArrowRight size={15} />
              </button>
              <button type="button" className="btn btn-secondary" onClick={onOpenExistingMap}>
                <span>View 3D Map</span>
              </button>
            </div>
          </div>
        )}

        {/* Primary CTA (single #254EDB action above the fold) */}
        {!hasSavedProgress && (
          <div className="landing-primary-cta">
            <button
              type="button"
              className="btn btn-primary btn-cta-lg"
              onClick={() => onStartAssessment('short', false)}
            >
              <Play size={16} />
              <span>Map My Personality (~7 min)</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onSelectDemo(demoPersonas[0]?.id ?? '')}
            >
              <Compass size={15} />
              <span>Preview Sample 3D Map</span>
            </button>
          </div>
        )}

        {/* Trust Strip */}
        <div className="trust-strip" role="note" aria-label="Privacy and scientific baseline">
          <ShieldCheck size={14} style={{ flexShrink: 0 }} />
          <span>Vanderbilt 2025 · 100% Local in Browser · Non-Clinical</span>
        </div>

        {/* Mode Selection Cards */}
        <div className="mode-section" aria-label="Assessment depth options">
          <div className="section-eyebrow">Choose Assessment Depth</div>
          <div className="mode-cards">
            <div className="mode-card is-recommended">
              <div className="mode-card-head">
                <div>
                  <span className="badge-soft">Recommended · ~7 min</span>
                  <h2 className="display-head mode-card-title">Quick Map (84 items)</h2>
                </div>
                <span className="tabular mode-stat">r = {model.meta.meanShortFormFacetR.toFixed(2)}</span>
              </div>
              <p className="mode-card-desc">
                Top 3 items per facet for rapid mobile completion. Upgrade to all 221 items anytime without repeating a single question.
              </p>
              <button
                type="button"
                className={hasSavedProgress ? 'btn btn-secondary' : 'btn btn-quiet-border'}
                onClick={() => onStartAssessment('short', hasSavedProgress && savedMode !== 'short')}
              >
                <span>{hasSavedProgress && savedMode === 'short' ? 'Continue Quick Map' : 'Start 84-Item Quick Map'}</span>
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="mode-card">
              <div className="mode-card-head">
                <div>
                  <span className="badge-neutral">Full Precision · ~18 min</span>
                  <h2 className="display-head mode-card-title">Complete TGA (221 items)</h2>
                </div>
                <span className="tabular mode-stat">28 facets</span>
              </div>
              <p className="mode-card-desc">
                The full published Vanderbilt IPIP-NEO hierarchy for maximum facet resolution across every item.
              </p>
              <button
                type="button"
                className="btn btn-quiet-border"
                onClick={() => onStartAssessment('full', false)}
              >
                <span>Start 221-Item Precision Map</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          {hasSavedProgress && (
            <div style={{ marginTop: 'var(--space-xs)' }}>
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() => onStartAssessment('short', true)}
              >
                <RotateCcw size={14} />
                <span>Start fresh from item 1</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right / Second Column: Interactive 3-Tier Teaser + Sample Personas */}
      <div className="landing-side">
        <div className="atlas-card teaser-card">
          <div className="teaser-header">
            <div>
              <div className="section-eyebrow">
                {expandedTraits ? 'Tier 2 · 6 Broad Traits Expanded' : 'Tier 1 · 3 Core Forces'}
              </div>
              <h2 className="display-head" style={{ fontSize: 'var(--text-xl)', marginTop: '2px' }}>
                Interactive Trait Preview
              </h2>
            </div>
            <button
              type="button"
              className="chip"
              aria-expanded={expandedTraits}
              onClick={() => setExpandedTraits((v) => !v)}
            >
              {expandedTraits ? <ChevronsDownUp size={14} /> : <ChevronsUpDown size={14} />}
              <span>{expandedTraits ? 'Collapse to 3' : 'Expand 6 traits'}</span>
            </button>
          </div>

          <div className="teaser-svg-wrap">
            <svg
              viewBox="0 0 340 245"
              className="teaser-svg"
              role="img"
              aria-label="Preview of 3 core personality forces connecting to 6 traits"
            >
              {/* Meta-Trait Links */}
              <line x1="170" y1="48" x2="72" y2="128" stroke="#3B5B78" strokeWidth="2" strokeOpacity="0.7" />
              <line x1="170" y1="48" x2="268" y2="128" stroke="#C93B2B" strokeWidth="2" strokeDasharray="5 4" strokeOpacity="0.8" />
              <line x1="72" y1="128" x2="268" y2="128" stroke="#3B5B78" strokeWidth="1.6" strokeOpacity="0.5" />

              {expandedTraits && (
                <g>
                  {/* Meta -> Trait couplings */}
                  <line x1="72" y1="128" x2="46" y2="206" stroke="#C93B2B" strokeWidth="1.6" strokeDasharray="5 4" />
                  <line x1="72" y1="128" x2="108" y2="206" stroke="#3B5B78" strokeWidth="1.8" />
                  <line x1="170" y1="48" x2="148" y2="206" stroke="#3B5B78" strokeWidth="1.8" />
                  <line x1="170" y1="48" x2="196" y2="206" stroke="#3B5B78" strokeWidth="1.8" />
                  <line x1="268" y1="128" x2="246" y2="206" stroke="#C93B2B" strokeWidth="1.6" strokeDasharray="5 4" />
                  <line x1="268" y1="128" x2="298" y2="206" stroke="#3B5B78" strokeWidth="1.8" />
                </g>
              )}

              {/* 3 Meta-Trait Nodes */}
              <g>
                <circle cx="170" cy="48" r="22" fill="#0F8B8D" stroke="#FFFFFF" strokeWidth="2.5" />
                <text x="170" y="18" textAnchor="middle" fontSize="11" fontWeight="600" fill="#18222F">
                  Expansive Energy
                </text>
                <text x="170" y="52" textAnchor="middle" fontSize="9.5" fill="#FFFFFF" fontFamily="Spline Sans Mono, monospace">
                  Plasticity
                </text>
              </g>

              <g>
                <circle cx="72" cy="128" r="22" fill="#1D5B9B" stroke="#FFFFFF" strokeWidth="2.5" />
                <text x="72" y="100" textAnchor="middle" fontSize="11" fontWeight="600" fill="#18222F">
                  Inner Grounding
                </text>
                <text x="72" y="132" textAnchor="middle" fontSize="9.5" fill="#FFFFFF" fontFamily="Spline Sans Mono, monospace">
                  Stability
                </text>
              </g>

              <g>
                <circle cx="268" cy="128" r="22" fill="#C86D14" stroke="#FFFFFF" strokeWidth="2.5" />
                <text x="268" y="100" textAnchor="middle" fontSize="11" fontWeight="600" fill="#18222F">
                  Unfiltered Drive
                </text>
                <text x="268" y="132" textAnchor="middle" fontSize="9.5" fill="#FFFFFF" fontFamily="Spline Sans Mono, monospace">
                  Disinhib.
                </text>
              </g>

              {/* 6 Expanded Traits */}
              {expandedTraits && (
                <g>
                  {[
                    { x: 46, color: '#C95B3C', label: 'Sensitivity' },
                    { x: 108, color: '#1D5B9B', label: 'Follow-Thru' },
                    { x: 148, color: '#0F8B8D', label: 'Warmth' },
                    { x: 196, color: '#7A5195', label: 'Curiosity' },
                    { x: 246, color: '#4A7C59', label: 'Principles' },
                    { x: 298, color: '#C86D14', label: 'Spontaneity' },
                  ].map((node) => (
                    <g key={node.label}>
                      <circle cx={node.x} cy="206" r="12" fill={node.color} stroke="#FFFFFF" strokeWidth="2" />
                      <text x={node.x} y="232" textAnchor="middle" fontSize="9.5" fontWeight="500" fill="#3A4656">
                        {node.label}
                      </text>
                    </g>
                  ))}
                </g>
              )}
            </svg>
          </div>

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

          {/* 3 Meta-Trait Pill Key */}
          <div className="meta-pill-grid">
            {model.metaTraits.map((m) => {
              const label = getConstructLabel(m.id, m.name);
              return (
                <div key={m.id} className="meta-pill-item" style={{ backgroundColor: `var(--color-meta-${m.number}-soft)` }}>
                  <div className="meta-pill-name" style={{ color: `var(--color-meta-${m.number}-ink)` }}>
                    {label.consumerName}
                  </div>
                  <div className="meta-pill-badge">{label.academicBadge}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Contrast Demo Profiles */}
        <div className="atlas-card sample-card">
          <div className="section-eyebrow">Explore Contrasting 3D Towers</div>
          <p className="sample-sub">
            Inspect how the interactive 3-tier 3D tower reveals real trait trade-offs before taking the survey.
          </p>
          <div className="demo-chip-list">
            {demoPersonas.map((demo) => (
              <button
                key={demo.id}
                type="button"
                className={`chip ${activeDemoName === demo.label ? 'is-active' : ''}`}
                onClick={() => onSelectDemo(demo.id)}
                title={demo.summary}
              >
                <Compass size={14} />
                <span>{demo.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
