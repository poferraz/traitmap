import { ArrowLeft, ArrowUpRight, Copy, Download, FileBarChart2, Sparkles, Zap } from 'lucide-react';
import { getConstructLabel } from '../data/labels';
import { describeConstructStanding, formatPatternInsight, formatPercentileStanding } from '../engine/insights';
import { formatOrdinal } from '../engine/scoring';
import type { ProfileResult, TgaModel } from '../types/tga';

interface InspectorPanelProps {
  model: TgaModel;
  profile: ProfileResult;
  answers: Record<string, number>;
  selectedId: string | null;
  activeDemoLabel: string | null;
  onSelectNode: (id: string | null) => void;
  onUpgradeToFull: () => void;
  onOpenSummary: () => void;
  onOpenAiTab: () => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  onCopySummary: () => void;
}

export function InspectorPanel({
  model,
  profile,
  answers,
  selectedId,
  activeDemoLabel,
  onSelectNode,
  onUpgradeToFull,
  onOpenSummary,
  onOpenAiTab,
  onExportPng,
  onExportSvg,
  onCopySummary,
}: InspectorPanelProps) {
  const facet = selectedId ? model.facets.find((f) => f.id === selectedId) : undefined;
  const trait = selectedId ? model.traits.find((t) => t.id === selectedId) : undefined;
  const meta = selectedId ? model.metaTraits.find((m) => m.id === selectedId) : undefined;

  if (facet) {
    const label = getConstructLabel(facet.id, facet.name);
    const score = profile.facets[facet.id];
    const standing = formatPercentileStanding(score.percentile, model.meta.sampleSize);
    const parentTrait = model.traits.find((t) => t.id === facet.traitId);
    const parentMeta = model.metaTraits.find((m) => m.id === facet.metaTraitId);
    const parentTraitLabel = parentTrait ? getConstructLabel(parentTrait.id, parentTrait.name) : null;
    const parentMetaLabel = parentMeta ? getConstructLabel(parentMeta.id, parentMeta.name) : null;

    const neighbors = model.edges.facets
      .filter((e) => e.source === facet.id || e.target === facet.id)
      .map((e) => {
        const otherId = e.source === facet.id ? e.target : e.source;
        const otherFacet = model.facets.find((f) => f.id === otherId)!;
        const otherLabel = getConstructLabel(otherId, otherFacet.name);
        return {
          id: otherId,
          consumerName: otherLabel.consumerName,
          academicBadge: otherLabel.academicBadge,
          weight: e.weight,
          pct: profile.facets[otherId]?.percentile ?? 50,
        };
      })
      .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
      .slice(0, 6);

    const facetItems = model.items.filter((it) => it.facetId === facet.id);

    return (
      <aside className="atlas-card inspector-pane" aria-label="Facet details">
        <div className="inspector-nav-row">
          <button type="button" className="btn btn-quiet" onClick={() => onSelectNode(null)}>
            <ArrowLeft size={14} />
            <span>Profile Overview</span>
          </button>
          <span className="tga-badge">{label.academicBadge}</span>
        </div>

        <div>
          <div className="section-eyebrow">
            {parentTraitLabel?.consumerName} → {parentMetaLabel?.consumerName}
          </div>
          <h2 className="display-head" style={{ fontSize: 'var(--text-2xl)', marginTop: '2px' }}>
            {label.consumerName}
          </h2>
        </div>

        <div className="atlas-well inspector-score-well">
          <div className="score-well-top">
            <span className="band-tag">{standing.bandLabel}</span>
            <span className="display-head tabular score-pct">{formatOrdinal(score.percentile)}</span>
          </div>
          <div className="score-bar-track">
            <div
              className="score-bar-fill"
              style={{
                backgroundColor: `var(--color-trait-${parentTrait?.number ?? 3})`,
                transform: `scaleX(${Math.max(0.03, score.percentile / 100)})`,
              }}
            />
          </div>
          <div className="score-well-meta tabular">
            <span>z = {score.zScore >= 0 ? `+${score.zScore.toFixed(2)}` : score.zScore.toFixed(2)}</span>
            <span>
              {score.answeredCount}/{score.totalCount} items ({score.precision === 'full' ? 'full' : `r = ${facet.shortFormR.toFixed(2)}`})
            </span>
          </div>
        </div>

        <p className="inspector-prose">
          {describeConstructStanding(
            facet.id,
            facet.name,
            score.percentile,
            facet.plainSummary,
            facet.highPole,
            facet.lowPole
          )}
        </p>

        <div>
          <h3 className="display-head inspector-subhead">Strongest Network Links</h3>
          <div className="link-list">
            {neighbors.map((nb) => (
              <button key={nb.id} type="button" className="link-list-item" onClick={() => onSelectNode(nb.id)}>
                <span>
                  <span style={{ fontWeight: 500 }}>{nb.consumerName}</span>{' '}
                  <span className="tabular muted-inline">({formatOrdinal(nb.pct)})</span>
                </span>
                <span
                  className="tabular edge-weight-pill"
                  style={{ color: nb.weight >= 0 ? 'var(--color-edge-pos)' : 'var(--color-edge-neg)' }}
                >
                  {nb.weight >= 0 ? `+${nb.weight.toFixed(2)}` : `−${Math.abs(nb.weight).toFixed(2)}`}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="display-head inspector-subhead">Underlying Items ({facetItems.length})</h3>
          <div className="item-evidence-list">
            {facetItems.map((it) => {
              const ans = answers[it.id];
              return (
                <div key={it.id} className="atlas-well item-evidence-row">
                  <span>{it.text}</span>
                  <span className="tabular item-evidence-val">{typeof ans === 'number' ? `${ans}/5` : '—'}</span>
                </div>
              );
            })}
          </div>
        </div>
      </aside>
    );
  }

  if (trait) {
    const label = getConstructLabel(trait.id, trait.name);
    const score = profile.traits[trait.id];
    const standing = formatPercentileStanding(score.percentile, model.meta.sampleSize);
    const parentMeta = model.metaTraits.find((m) => m.id === trait.metaTraitId);
    const parentMetaLabel = parentMeta ? getConstructLabel(parentMeta.id, parentMeta.name) : null;

    return (
      <aside className="atlas-card inspector-pane" aria-label="Trait details">
        <div className="inspector-nav-row">
          <button type="button" className="btn btn-quiet" onClick={() => onSelectNode(null)}>
            <ArrowLeft size={14} />
            <span>Profile Overview</span>
          </button>
          <span className="tga-badge">{label.academicBadge}</span>
        </div>

        <div>
          <div className="section-eyebrow">
            Level 2 Trait · {parentMetaLabel?.consumerName}
          </div>
          <h2 className="display-head" style={{ fontSize: 'var(--text-2xl)', marginTop: '2px' }}>
            {label.consumerName}
          </h2>
        </div>

        <div className="atlas-well inspector-score-well">
          <div className="score-well-top">
            <span className="band-tag">{standing.bandLabel}</span>
            <span className="display-head tabular score-pct">{formatOrdinal(score.percentile)}</span>
          </div>
          <div className="score-bar-track">
            <div
              className="score-bar-fill"
              style={{
                backgroundColor: `var(--color-trait-${trait.number})`,
                transform: `scaleX(${Math.max(0.03, score.percentile / 100)})`,
              }}
            />
          </div>
        </div>

        <p className="inspector-prose">
          {describeConstructStanding(
            trait.id,
            trait.name,
            score.percentile,
            trait.plainSummary,
            trait.highPole,
            trait.lowPole
          )}
        </p>

        <div>
          <h3 className="display-head inspector-subhead">Child Facets ({trait.facetIds.length})</h3>
          <div className="link-list">
            {trait.facetIds.map((fid) => {
              const f = model.facets.find((x) => x.id === fid)!;
              const fLabel = getConstructLabel(fid, f.name);
              const fs = profile.facets[fid];
              return (
                <button key={fid} type="button" className="link-list-item" onClick={() => onSelectNode(fid)}>
                  <span>
                    <span style={{ fontWeight: 500 }}>{fLabel.consumerName}</span>{' '}
                    <span className="tga-mini-inline">{f.name}</span>
                  </span>
                  <span className="tabular" style={{ fontWeight: 600 }}>
                    {formatOrdinal(fs.percentile)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    );
  }

  if (meta) {
    const label = getConstructLabel(meta.id, meta.name);
    const score = profile.metaTraits[meta.id];
    const standing = formatPercentileStanding(score.percentile, model.meta.sampleSize);

    return (
      <aside className="atlas-card inspector-pane" aria-label="Core force details">
        <div className="inspector-nav-row">
          <button type="button" className="btn btn-quiet" onClick={() => onSelectNode(null)}>
            <ArrowLeft size={14} />
            <span>Profile Overview</span>
          </button>
          <span className="tga-badge">{label.academicBadge}</span>
        </div>

        <div>
          <div className="section-eyebrow">Level 3 Core Force</div>
          <h2 className="display-head" style={{ fontSize: 'var(--text-2xl)', marginTop: '2px' }}>
            {label.consumerName}
          </h2>
        </div>

        <div className="atlas-well inspector-score-well">
          <div className="score-well-top">
            <span className="band-tag">{standing.bandLabel}</span>
            <span className="display-head tabular score-pct">{formatOrdinal(score.percentile)}</span>
          </div>
          <div className="score-bar-track">
            <div
              className="score-bar-fill"
              style={{
                backgroundColor: `var(--color-meta-${meta.number})`,
                transform: `scaleX(${Math.max(0.03, score.percentile / 100)})`,
              }}
            />
          </div>
        </div>

        <p className="inspector-prose">
          {describeConstructStanding(
            meta.id,
            meta.name,
            score.percentile,
            meta.plainSummary,
            meta.highPole,
            meta.lowPole
          )}
        </p>

        <div>
          <h3 className="display-head inspector-subhead">Constituent Traits</h3>
          <div className="link-list">
            {meta.traitIds.map((tid) => {
              const t = model.traits.find((x) => x.id === tid)!;
              const tLabel = getConstructLabel(tid, t.name);
              const ts = profile.traits[tid];
              return (
                <button key={tid} type="button" className="link-list-item" onClick={() => onSelectNode(tid)}>
                  <span>
                    <span style={{ fontWeight: 500 }}>{tLabel.consumerName}</span>{' '}
                    <span className="tga-mini-inline">{t.name}</span>
                  </span>
                  <span className="tabular" style={{ fontWeight: 600 }}>
                    {formatOrdinal(ts.percentile)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    );
  }

  // Default Profile Overview inside Inspector
  const standoutFacets = Object.values(profile.facets)
    .sort((a, b) => Math.abs(b.percentile - 50) - Math.abs(a.percentile - 50))
    .slice(0, 5);

  return (
    <aside className="atlas-card inspector-pane" aria-label="Profile Summary">
      <div className="inspector-nav-row">
        <h2 className="display-head" style={{ fontSize: 'var(--text-xl)' }}>
          {activeDemoLabel ? `Sample: ${activeDemoLabel}` : 'Your TGA Profile'}
        </h2>
        <span className="tabular muted-inline" style={{ fontSize: 'var(--text-xs)' }}>
          {profile.answeredCount}/{profile.totalTargetCount} items
        </span>
      </div>

      {profile.mode === 'short' && !activeDemoLabel && (
        <div className="atlas-well" style={{ padding: 'var(--space-sm)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-2)', marginBottom: '6px' }}>
            Quick Map (r = {model.meta.meanShortFormFacetR.toFixed(2)}). Tap any 3D node or bar below to inspect links.
          </div>
          <button type="button" className="chip" onClick={onUpgradeToFull}>
            <ArrowUpRight size={13} />
            <span>Upgrade to 221 Items (+137)</span>
          </button>
        </div>
      )}

      {/* 3 Core Forces */}
      <div>
        <div className="section-eyebrow" style={{ marginBottom: 'var(--space-xs)' }}>
          Level 3 · 3 Core Forces
        </div>
        <div className="bar-stack">
          {model.metaTraits.map((m) => {
            const label = getConstructLabel(m.id, m.name);
            const sc = profile.metaTraits[m.id];
            return (
              <button key={m.id} type="button" className="bar-row-btn" onClick={() => onSelectNode(m.id)}>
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
                      backgroundColor: `var(--color-meta-${m.number})`,
                      transform: `scaleX(${Math.max(0.03, sc.percentile / 100)})`,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6 Broad Traits */}
      <div>
        <div className="section-eyebrow" style={{ marginBottom: 'var(--space-xs)' }}>
          Level 2 · 6 Broad Traits
        </div>
        <div className="bar-stack">
          {model.traits.map((t) => {
            const label = getConstructLabel(t.id, t.name);
            const sc = profile.traits[t.id];
            return (
              <button key={t.id} type="button" className="bar-row-btn" onClick={() => onSelectNode(t.id)}>
                <div className="bar-row-head">
                  <span>
                    <span style={{ fontWeight: 500 }}>{label.consumerName}</span>{' '}
                    <span className="tga-mini-inline">{t.name}</span>
                  </span>
                  <span className="tabular muted-inline">{formatOrdinal(sc.percentile)}</span>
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
              </button>
            );
          })}
        </div>
      </div>

      {/* Standout Facets */}
      <div>
        <div className="section-eyebrow" style={{ marginBottom: 'var(--space-xs)' }}>
          Standout Facets
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {standoutFacets.map((f) => {
            const label = getConstructLabel(f.id, f.name);
            return (
              <button key={f.id} type="button" className="chip" onClick={() => onSelectNode(f.id)}>
                <span>{label.consumerName}</span>
                <span className="tabular" style={{ fontWeight: 600 }}>
                  {Math.round(f.percentile)}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Key Couplings & Tensions */}
      <div>
        <div className="section-eyebrow" style={{ marginBottom: 'var(--space-xs)' }}>
          Standout Couplings & Tensions
        </div>
        {profile.patterns.length === 0 ? (
          <p className="muted-inline" style={{ fontSize: 'var(--text-xs)' }}>
            Your facets sit near population midpoints without sharp cross-edge splits.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {profile.patterns.slice(0, 3).map((p) => {
              const info = formatPatternInsight(p);
              return (
                <button
                  key={p.id}
                  type="button"
                  className="atlas-well pattern-mini-card"
                  onClick={() => onSelectNode(p.sourceId)}
                >
                  <div className="pattern-mini-top">
                    <span
                      style={{
                        color: p.edgeWeight >= 0 ? 'var(--color-edge-pos)' : 'var(--color-edge-neg)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontWeight: 600,
                      }}
                    >
                      <Zap size={12} />
                      <span>{p.kind === 'synergy' ? 'Synergy' : 'Distinctive Tension'}</span>
                    </span>
                    <span className="tabular muted-inline">{info.rFormatted}</span>
                  </div>
                  <div style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--color-ink)' }}>
                    {info.title}
                  </div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-2)', lineHeight: 1.45 }}>
                    {info.summary}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* End-of-Explorer CTAs */}
      <div className="inspector-cta-stack">
        <button type="button" className="btn btn-primary" onClick={onOpenSummary} style={{ width: '100%' }}>
          <FileBarChart2 size={15} />
          <span>View Results &amp; Export</span>
        </button>

        <div className="inspector-export-row">
          <button type="button" className="btn btn-secondary" onClick={onExportPng}>
            <Download size={14} />
            <span>PNG</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={onExportSvg}>
            <Download size={14} />
            <span>SVG</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={onCopySummary}>
            <Copy size={14} />
            <span>Copy</span>
          </button>
        </div>

        <button type="button" className="btn btn-quiet" onClick={onOpenAiTab} style={{ width: '100%' }}>
          <Sparkles size={14} />
          <span>Optional BYOK AI Reflection</span>
        </button>
      </div>
    </aside>
  );
}
