import { ArrowLeft, ArrowUpRight, Sparkles, Zap } from 'lucide-react';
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
  onOpenAiTab: () => void;
}

export function InspectorPanel({
  model,
  profile,
  answers,
  selectedId,
  activeDemoLabel,
  onSelectNode,
  onUpgradeToFull,
  onOpenAiTab,
}: InspectorPanelProps) {
  const facet = selectedId ? model.facets.find((f) => f.id === selectedId) : undefined;
  const trait = selectedId ? model.traits.find((t) => t.id === selectedId) : undefined;
  const meta = selectedId ? model.metaTraits.find((m) => m.id === selectedId) : undefined;

  if (facet) {
    const score = profile.facets[facet.id];
    const parentTrait = model.traits.find((t) => t.id === facet.traitId);
    const parentMeta = model.metaTraits.find((m) => m.id === facet.metaTraitId);
    const neighbors = model.edges.facets
      .filter((e) => e.source === facet.id || e.target === facet.id)
      .map((e) => {
        const otherId = e.source === facet.id ? e.target : e.source;
        const otherFacet = model.facets.find((f) => f.id === otherId)!;
        return { id: otherId, name: otherFacet.name, weight: e.weight, pct: profile.facets[otherId]?.percentile ?? 50 };
      })
      .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
      .slice(0, 8);

    const facetItems = model.items.filter((it) => it.facetId === facet.id);

    return (
      <aside className="clear-panel inspector-pane" aria-label="Node details">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" className="btn btn-quiet" onClick={() => onSelectNode(null)}>
            <ArrowLeft size={14} />
            <span>Profile Summary</span>
          </button>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
            Level 1 Facet
          </span>
        </div>

        <div>
          <h2 className="display-head" style={{ fontSize: 'var(--text-2xl)' }}>
            {facet.name}
          </h2>
          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-muted)', marginTop: '4px' }}>
            {parentTrait?.name} → {parentMeta?.name}
          </div>
        </div>

        <div className="clear-well" style={{ padding: 'var(--space-md)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 'var(--space-xs)' }}>
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)' }}>Your percentile</span>
            <span className="display-head tabular" style={{ fontSize: 'var(--text-2xl)' }}>
              {formatOrdinal(score.percentile)}
            </span>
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
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-xs)', color: 'var(--color-muted)', marginTop: '6px' }}>
            <span className="tabular">z = {score.zScore >= 0 ? `+${score.zScore.toFixed(2)}` : score.zScore.toFixed(2)}</span>
            <span className="tabular">
              {score.answeredCount}/{score.totalCount} items ({score.precision === 'full' ? 'full precision' : `r = ${facet.shortFormR.toFixed(2)}`})
            </span>
          </div>
        </div>

        <div style={{ fontSize: 'var(--text-sm)', lineHeight: 1.6, color: 'var(--color-ink-2)' }}>
          <p style={{ marginTop: 0 }}>{facet.plainSummary}</p>
          <div>
            <strong>Higher pole:</strong> {facet.highPole}
          </div>
          <div style={{ marginTop: '4px' }}>
            <strong>Lower pole:</strong> {facet.lowPole}
          </div>
        </div>

        <div>
          <h3 className="display-head" style={{ fontSize: 'var(--text-md)', marginBottom: 'var(--space-xs)' }}>
            Strongest TGA Network Links
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {neighbors.map((nb) => (
              <button
                key={nb.id}
                type="button"
                className="btn-quiet"
                style={{
                  borderRadius: 'var(--radius-inner)',
                  padding: '8px 10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  width: '100%',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
                onClick={() => onSelectNode(nb.id)}
              >
                <span>
                  {nb.name} <span className="tabular" style={{ color: 'var(--color-muted)' }}>({formatOrdinal(nb.pct)})</span>
                </span>
                <span
                  className="tabular"
                  style={{
                    fontWeight: 500,
                    color: nb.weight >= 0 ? 'var(--color-edge-pos)' : 'var(--color-edge-neg)',
                  }}
                >
                  {nb.weight >= 0 ? `+${nb.weight.toFixed(2)}` : nb.weight.toFixed(2)}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="display-head" style={{ fontSize: 'var(--text-md)', marginBottom: 'var(--space-xs)' }}>
            Underlying IPIP Items ({facetItems.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: 'var(--text-xs)' }}>
            {facetItems.map((it) => {
              const ans = answers[it.id];
              return (
                <div
                  key={it.id}
                  className="clear-well"
                  style={{ padding: '8px 10px', display: 'flex', justifyContent: 'space-between', gap: '8px' }}
                >
                  <span style={{ color: 'var(--color-ink-2)' }}>
                    {it.text}{' '}
                    <span className="tabular" style={{ color: 'var(--color-muted)' }}>
                      (w={it.firstLoading.toFixed(2)})
                    </span>
                  </span>
                  <span className="tabular" style={{ fontWeight: 500, color: 'var(--color-ink)', whiteSpace: 'nowrap' }}>
                    {typeof ans === 'number' ? `${ans}/5` : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </aside>
    );
  }

  if (trait) {
    const score = profile.traits[trait.id];
    const parentMeta = model.metaTraits.find((m) => m.id === trait.metaTraitId);
    return (
      <aside className="clear-panel inspector-pane" aria-label="Trait details">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" className="btn btn-quiet" onClick={() => onSelectNode(null)}>
            <ArrowLeft size={14} />
            <span>Profile Summary</span>
          </button>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>Level 2 Trait</span>
        </div>

        <div>
          <h2 className="display-head" style={{ fontSize: 'var(--text-2xl)' }}>
            {trait.name}
          </h2>
          <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-muted)', marginTop: '4px' }}>
            Feeds into {parentMeta?.name} (loading {trait.thirdLoading >= 0 ? `+${trait.thirdLoading.toFixed(2)}` : trait.thirdLoading.toFixed(2)})
          </div>
        </div>

        <div className="clear-well" style={{ padding: 'var(--space-md)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 'var(--space-xs)' }}>
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)' }}>Your percentile</span>
            <span className="display-head tabular" style={{ fontSize: 'var(--text-2xl)' }}>
              {formatOrdinal(score.percentile)}
            </span>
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

        <div style={{ fontSize: 'var(--text-sm)', lineHeight: 1.6, color: 'var(--color-ink-2)' }}>
          <p style={{ marginTop: 0 }}>{trait.plainSummary}</p>
          <div><strong>Higher pole:</strong> {trait.highPole}</div>
          <div style={{ marginTop: '4px' }}><strong>Lower pole:</strong> {trait.lowPole}</div>
        </div>

        <div>
          <h3 className="display-head" style={{ fontSize: 'var(--text-md)', marginBottom: 'var(--space-xs)' }}>
            Child Facets ({trait.facetIds.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {trait.facetIds.map((fid) => {
              const f = model.facets.find((x) => x.id === fid)!;
              const fs = profile.facets[fid];
              return (
                <button
                  key={fid}
                  type="button"
                  className="btn-quiet"
                  style={{
                    borderRadius: 'var(--radius-inner)',
                    padding: '8px 10px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    width: '100%',
                    cursor: 'pointer',
                  }}
                  onClick={() => onSelectNode(fid)}
                >
                  <span>{f.name}</span>
                  <span className="tabular" style={{ fontWeight: 500 }}>{formatOrdinal(fs.percentile)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    );
  }

  if (meta) {
    const score = profile.metaTraits[meta.id];
    return (
      <aside className="clear-panel inspector-pane" aria-label="Meta-trait details">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" className="btn btn-quiet" onClick={() => onSelectNode(null)}>
            <ArrowLeft size={14} />
            <span>Profile Summary</span>
          </button>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>Level 3 Meta-Trait</span>
        </div>

        <h2 className="display-head" style={{ fontSize: 'var(--text-2xl)' }}>
          {meta.name}
        </h2>

        <div className="clear-well" style={{ padding: 'var(--space-md)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 'var(--space-xs)' }}>
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)' }}>Your percentile</span>
            <span className="display-head tabular" style={{ fontSize: 'var(--text-2xl)' }}>
              {formatOrdinal(score.percentile)}
            </span>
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

        <div style={{ fontSize: 'var(--text-sm)', lineHeight: 1.6, color: 'var(--color-ink-2)' }}>
          <p style={{ marginTop: 0 }}>{meta.plainSummary}</p>
          <div><strong>Higher pole:</strong> {meta.highPole}</div>
          <div style={{ marginTop: '4px' }}><strong>Lower pole:</strong> {meta.lowPole}</div>
        </div>

        <div>
          <h3 className="display-head" style={{ fontSize: 'var(--text-md)', marginBottom: 'var(--space-xs)' }}>
            Constituent Traits
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {meta.traitIds.map((tid) => {
              const t = model.traits.find((x) => x.id === tid)!;
              const ts = profile.traits[tid];
              return (
                <button
                  key={tid}
                  type="button"
                  className="btn-quiet"
                  style={{
                    borderRadius: 'var(--radius-inner)',
                    padding: '8px 10px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    width: '100%',
                    cursor: 'pointer',
                  }}
                  onClick={() => onSelectNode(tid)}
                >
                  <span>
                    {t.name} <span className="tabular" style={{ color: 'var(--color-muted)' }}>({t.thirdLoading >= 0 ? '+' : ''}{t.thirdLoading.toFixed(2)})</span>
                  </span>
                  <span className="tabular" style={{ fontWeight: 500 }}>{formatOrdinal(ts.percentile)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    );
  }

  // Default Profile Summary view when no single node is selected
  const standoutFacets = Object.values(profile.facets)
    .sort((a, b) => Math.abs(b.percentile - 50) - Math.abs(a.percentile - 50))
    .slice(0, 5);

  return (
    <aside className="clear-panel inspector-pane" aria-label="Profile Summary">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <h2 className="display-head" style={{ fontSize: 'var(--text-xl)' }}>
          {activeDemoLabel ? `Demo: ${activeDemoLabel}` : 'Your TGA Profile'}
        </h2>
        <span className="tabular" style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
          {profile.answeredCount}/{profile.totalTargetCount} items
        </span>
      </div>

      {profile.mode === 'short' && !activeDemoLabel && (
        <div className="clear-well" style={{ padding: 'var(--space-sm)' }}>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-2)', marginBottom: '6px' }}>
            Quick Map active (mean r = {model.meta.meanShortFormFacetR.toFixed(2)}). Click any 3D node to inspect its links.
          </div>
          <button type="button" className="chip" onClick={onUpgradeToFull}>
            <ArrowUpRight size={13} />
            <span>Upgrade to 221-Item Precision (+137)</span>
          </button>
        </div>
      )}

      {/* Level 3 Meta-Traits */}
      <div>
        <h3 className="display-head" style={{ fontSize: 'var(--text-md)', marginBottom: 'var(--space-xs)' }}>
          Level 3 Meta-Traits
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {model.metaTraits.map((m) => {
            const sc = profile.metaTraits[m.id];
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectNode(m.id)}
                style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: 'pointer', width: '100%' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-sm)', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 500, color: 'var(--color-ink)' }}>{m.name}</span>
                  <span className="tabular" style={{ color: 'var(--color-ink-2)' }}>{formatOrdinal(sc.percentile)} pct</span>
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

      {/* Level 2 Traits */}
      <div>
        <h3 className="display-head" style={{ fontSize: 'var(--text-md)', marginBottom: 'var(--space-xs)' }}>
          Level 2 Traits
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {model.traits.map((t) => {
            const sc = profile.traits[t.id];
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectNode(t.id)}
                style={{ background: 'none', border: 0, padding: 0, textAlign: 'left', cursor: 'pointer', width: '100%' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-sm)', marginBottom: '3px' }}>
                  <span style={{ color: 'var(--color-ink)' }}>{t.name}</span>
                  <span className="tabular" style={{ color: 'var(--color-muted)' }}>{formatOrdinal(sc.percentile)}</span>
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

      {/* Top Standout Facets */}
      <div>
        <h3 className="display-head" style={{ fontSize: 'var(--text-md)', marginBottom: 'var(--space-xs)' }}>
          Standout Facets
        </h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {standoutFacets.map((f) => (
            <button key={f.id} type="button" className="chip" onClick={() => onSelectNode(f.id)}>
              <span>{f.name}</span>
              <span className="tabular" style={{ color: 'var(--color-accent)' }}>{Math.round(f.percentile)}%</span>
            </button>
          ))}
        </div>
      </div>

      {/* Detected Synergies & Tensions */}
      <div>
        <h3 className="display-head" style={{ fontSize: 'var(--text-md)', marginBottom: 'var(--space-xs)' }}>
          Personal Synergies & Tensions
        </h3>
        {profile.patterns.length === 0 ? (
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)', margin: 0 }}>
            Your facet scores sit close to population midpoints without sharp cross-edge divergences.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {profile.patterns.slice(0, 5).map((p) => (
              <button
                key={p.id}
                type="button"
                className="clear-well"
                onClick={() => onSelectNode(p.sourceId)}
                style={{
                  padding: '10px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  border: 'var(--rule-hair) solid var(--color-rule)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 'var(--text-xs)', fontWeight: 500, marginBottom: '4px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: p.kind === 'synergy' ? 'var(--color-synergy)' : 'var(--color-tension)' }}>
                    <Zap size={12} />
                    <span>{p.kind === 'synergy' ? 'Synergy' : 'Distinctive Tension'}</span>
                  </span>
                  <span className="tabular" style={{ color: 'var(--color-muted)' }}>r = {p.edgeWeight.toFixed(2)}</span>
                </div>
                <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--color-ink)' }}>
                  {p.sourceName} &amp; {p.targetName}
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-2)', marginTop: '2px', lineHeight: 1.45 }}>
                  {p.explanation}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <button type="button" className="btn btn-primary" onClick={onOpenAiTab} style={{ width: '100%' }}>
        <Sparkles size={15} />
        <span>Reflect with BYOK AI</span>
      </button>
    </aside>
  );
}
