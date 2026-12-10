import { ArrowRight, Compass, Play, RotateCcw, Sparkles } from 'lucide-react';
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
  const targetTotal = savedMode === 'full' ? model.meta.fullFormItems : model.meta.shortFormItems;
  const hasSavedProgress = savedAnsweredCount > 0 && !activeDemoName;

  return (
    <section className="overview-grid" aria-labelledby="overview-heading">
      <div className="clear-panel" style={{ padding: 'var(--space-xl)' }}>
        <h1 id="overview-heading" className="display-head overview-hero-title">
          See how your personality fits together in three dimensions
        </h1>
        <p className="overview-lead">
          Based on Vanderbilt University and collaborators&apos; Taxonomic Graph Analysis
          (Samo et al., 2025) across <span className="tabular">{model.meta.sampleSize.toLocaleString()}</span> people,
          this interactive 3D map replaces rigid labels with a living hierarchy of traits and real-world tensions.
        </p>

        {hasSavedProgress && (
          <div
            className="clear-well"
            style={{
              padding: 'var(--space-md)',
              marginBottom: 'var(--space-lg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-md)',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontWeight: 500, color: 'var(--color-ink)' }}>
                Saved local progress ({savedAnsweredCount} of {targetTotal} items answered)
              </div>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-muted)' }}>
                Stored only in your browser. Continue where you stopped or view your current 3D tower.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={onResumeAssessment}>
                <span>Resume</span>
                <ArrowRight size={15} />
              </button>
              <button type="button" className="btn btn-secondary" onClick={onOpenExistingMap}>
                <span>View Current Map</span>
              </button>
            </div>
          </div>
        )}

        <div className="mode-list" aria-label="Choose how to begin">
          <div className="mode-row">
            <div>
              <div style={{ fontWeight: 500, fontSize: 'var(--text-md)', color: 'var(--color-ink)' }}>
                Quick Map (84 items, about 7 minutes)
              </div>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', marginTop: '2px' }}>
                Top 3 highest-loading items per facet (mean correlation r ={' '}
                <span className="tabular">{model.meta.meanShortFormFacetR.toFixed(2)}</span> with full TGA).
                You can upgrade to all 221 items anytime without re-answering.
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onStartAssessment('short', hasSavedProgress && savedMode !== 'short')}
            >
              <Play size={15} />
              <span>Start Quick Map</span>
            </button>
          </div>

          <div className="mode-row">
            <div>
              <div style={{ fontWeight: 500, fontSize: 'var(--text-md)', color: 'var(--color-ink)' }}>
                Precision TGA Map (221 items, about 18 minutes)
              </div>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', marginTop: '2px' }}>
                The complete published TGA instrument reproduced directly from the public-domain IPIP-NEO dataset.
              </div>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onStartAssessment('full', false)}
            >
              <span>Start Full Map</span>
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="mode-row">
            <div>
              <div style={{ fontWeight: 500, fontSize: 'var(--text-md)', color: 'var(--color-ink)' }}>
                Explore a Sample 3D Tower First
              </div>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', marginTop: '2px' }}>
                Inspect how the rotatable 3-tier tower works using contrasting demo profiles before taking the test.
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap', marginTop: 'var(--space-sm)' }}>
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
        </div>

        {hasSavedProgress && (
          <div style={{ marginTop: 'var(--space-md)' }}>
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

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
        <div className="clear-panel" style={{ padding: 'var(--space-lg)' }}>
          <h2 className="display-head" style={{ fontSize: 'var(--text-xl)', marginBottom: 'var(--space-sm)' }}>
            How your individual map works
          </h2>
          <p style={{ fontSize: 'var(--text-sm)', lineHeight: 1.6, color: 'var(--color-ink-2)', marginBottom: 'var(--space-md)' }}>
            A statistical network cannot be estimated from a single person alone. Instead, this atlas separates what is
            uniquely yours from the empirically measured structure across 149,337 people:
          </p>

          <table className="tier-table">
            <thead>
              <tr>
                <th>Visual Layer</th>
                <th>What It Shows</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ fontWeight: 500 }}>Top plane (3 nodes)</td>
                <td>Stability, Plasticity, Disinhibition</td>
                <td>Your deterministic percentile</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 500 }}>Middle plane (6 nodes)</td>
                <td>Neuroticism, Sociability, Conscientiousness, Integrity, Openness, Impulsivity</td>
                <td>Your deterministic percentile</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 500 }}>Bottom plane (28 nodes)</td>
                <td>28 narrow facets (toggleable 221-item base layer underneath)</td>
                <td>Your deterministic percentile</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 500 }}>Green and red edges</td>
                <td>Empirical partial correlations showing how facets reinforce or oppose one another</td>
                <td>Samo et al. (2025) TGA graph</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 500 }}>Synergy & tension highlights</td>
                <td>Where your scores ride along typical clusters vs. break the population pattern</td>
                <td>Computed deterministically</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="clear-panel" style={{ padding: 'var(--space-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', marginBottom: 'var(--space-xs)' }}>
            <Sparkles size={16} style={{ color: 'var(--color-accent)' }} />
            <h2 className="display-head" style={{ fontSize: 'var(--text-lg)' }}>
              Private, deterministic, non-clinical
            </h2>
          </div>
          <ul
            style={{
              margin: 0,
              paddingLeft: 'var(--space-md)',
              fontSize: 'var(--text-sm)',
              lineHeight: 1.65,
              color: 'var(--color-ink-2)',
            }}
          >
            <li>All scoring runs deterministically inside your browser using published EGAnet loadings.</li>
            <li>Your answers stay in local browser storage with zero backend database or tracking.</li>
            <li>Optional AI reflection and Nano Banana 3 studio exports run strictly via your own BYOK API key.</li>
            <li>Educational self-exploration only, not a clinical or diagnostic tool.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
