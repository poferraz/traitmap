import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import type { AssessmentMode, TgaItem, TgaModel } from '../types/tga';

interface AssessmentScreenProps {
  model: TgaModel;
  mode: AssessmentMode;
  answers: Record<string, number>;
  onAnswer: (itemId: string, value: number) => void;
  onUpgradeToFull: () => void;
  onReset: () => void;
  onFinish: () => void;
  onBackToOverview: () => void;
}

const ITEMS_PER_PAGE = 6;

const LIKERT_OPTIONS = [
  { value: 1, label: 'Very inaccurate' },
  { value: 2, label: 'Moderately inaccurate' },
  { value: 3, label: 'Neither' },
  { value: 4, label: 'Moderately accurate' },
  { value: 5, label: 'Very accurate' },
];

export function AssessmentScreen({
  model,
  mode,
  answers,
  onAnswer,
  onUpgradeToFull,
  onReset,
  onFinish,
  onBackToOverview,
}: AssessmentScreenProps) {
  // Ordered item queue: in 'short' mode show the 84 short-form items;
  // in 'full' mode place unanswered items or short-form items first cleanly in canonical index order
  const queueItems = useMemo<TgaItem[]>(() => {
    if (mode === 'short') {
      return model.items.filter((it) => it.isShortForm);
    }
    return model.items;
  }, [model.items, mode]);

  const totalItems = queueItems.length;
  const answeredCount = queueItems.filter((it) => typeof answers[it.id] === 'number').length;
  const progressRatio = totalItems > 0 ? answeredCount / totalItems : 0;

  // Start on the first page that still has an unanswered item
  const firstIncompletePage = useMemo(() => {
    const idx = queueItems.findIndex((it) => typeof answers[it.id] !== 'number');
    return idx < 0 ? 0 : Math.floor(idx / ITEMS_PER_PAGE);
  }, [queueItems, answers]);

  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const [page, setPage] = useState<number>(firstIncompletePage);
  const [focusedItemIdx, setFocusedItemIdx] = useState<number>(0);

  useEffect(() => {
    if (page >= totalPages) setPage(totalPages - 1);
  }, [page, totalPages]);

  const pageItems = queueItems.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);

  // Keyboard shortcuts: 1-5 answers the focused item and advances focus/page; Left/Right turns pages
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key >= '1' && e.key <= '5') {
        const current = pageItems[focusedItemIdx];
        if (!current) return;
        e.preventDefault();
        onAnswer(current.id, Number(e.key));
        if (focusedItemIdx < pageItems.length - 1) {
          setFocusedItemIdx((idx) => idx + 1);
        } else if (page < totalPages - 1) {
          setPage((p) => p + 1);
          setFocusedItemIdx(0);
        }
      } else if (e.key === 'ArrowRight' && page < totalPages - 1) {
        e.preventDefault();
        setPage((p) => p + 1);
        setFocusedItemIdx(0);
      } else if (e.key === 'ArrowLeft' && page > 0) {
        e.preventDefault();
        setPage((p) => p - 1);
        setFocusedItemIdx(0);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [pageItems, focusedItemIdx, page, totalPages, onAnswer]);

  const isComplete = answeredCount === totalItems;

  return (
    <section className="assessment-wrap" aria-labelledby="assessment-title">
      <div className="clear-panel" style={{ padding: 'var(--space-lg)' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 'var(--space-md)',
            flexWrap: 'wrap',
            marginBottom: 'var(--space-sm)',
          }}
        >
          <div>
            <h1 id="assessment-title" className="display-head" style={{ fontSize: 'var(--text-xl)' }}>
              {mode === 'short' ? 'Quick TGA Assessment (84 items)' : 'Precision TGA Assessment (221 items)'}
            </h1>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-muted)', marginTop: '2px' }}>
              Describe how accurately each statement reflects you generally. Keyboard shortcuts: keys 1 to 5 answer and advance.
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
            <button type="button" className="btn btn-quiet" onClick={onBackToOverview}>
              Save & Exit
            </button>
            {answeredCount > 0 && (
              <button type="button" className="btn btn-quiet" onClick={onReset} title="Clear answers">
                <RotateCcw size={14} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-xs)' }}>
          <span className="tabular" style={{ fontWeight: 500, color: 'var(--color-ink)' }}>
            {answeredCount} of {totalItems} answered ({Math.round(progressRatio * 100)}%)
          </span>
          <span className="tabular" style={{ color: 'var(--color-muted)' }}>
            Page {page + 1} of {totalPages}
          </span>
        </div>

        <div className="progress-track" role="progressbar" aria-valuenow={Math.round(progressRatio * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-fill" style={{ transform: `scaleX(${progressRatio})` }} />
        </div>

        {mode === 'short' && (
          <div
            style={{
              marginTop: 'var(--space-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-sm)',
              flexWrap: 'wrap',
              fontSize: 'var(--text-sm)',
              color: 'var(--color-ink-2)',
            }}
          >
            <span>Want maximum psychometric precision across every facet?</span>
            <button type="button" className="chip" onClick={onUpgradeToFull}>
              <Sparkles size={14} />
              <span>Upgrade to Full 221-Item TGA (+137 items)</span>
            </button>
          </div>
        )}
      </div>

      {/* Likert Legend */}
      <div
        className="clear-well"
        style={{
          padding: 'var(--space-xs) var(--space-lg)',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 'var(--space-xs)',
          fontSize: 'var(--text-xs)',
          color: 'var(--color-muted)',
        }}
      >
        {LIKERT_OPTIONS.map((opt) => (
          <span key={opt.value} className="tabular">
            <strong style={{ color: 'var(--color-ink)' }}>{opt.value}</strong> = {opt.label}
          </span>
        ))}
      </div>

      {/* Item Cards */}
      <div className="clear-panel">
        {pageItems.map((item, idx) => {
          const selectedVal = answers[item.id];
          const isFocused = idx === focusedItemIdx;
          return (
            <div
              key={item.id}
              className={`item-row ${isFocused ? 'is-focused' : ''}`}
              onClick={() => setFocusedItemIdx(idx)}
            >
              <div>
                <div style={{ fontSize: 'var(--text-md)', color: 'var(--color-ink)', fontWeight: 400 }}>
                  <span className="tabular" style={{ color: 'var(--color-muted)', marginRight: 'var(--space-xs)', fontSize: 'var(--text-sm)' }}>
                    {page * ITEMS_PER_PAGE + idx + 1}.
                  </span>
                  {item.text}
                </div>
              </div>

              <div className="likert-group" role="radiogroup" aria-label={item.text}>
                {LIKERT_OPTIONS.map((opt) => {
                  const active = selectedVal === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={`${opt.value} ${opt.label}`}
                      title={opt.label}
                      className={`likert-btn ${active ? 'is-selected' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onAnswer(item.id, opt.value);
                        if (idx < pageItems.length - 1) setFocusedItemIdx(idx + 1);
                      }}
                    >
                      {opt.value}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination & Finish */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setPage((p) => Math.max(0, p - 1));
            setFocusedItemIdx(0);
          }}
          disabled={page === 0}
        >
          <ArrowLeft size={15} />
          <span>Previous</span>
        </button>

        <div style={{ display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
          {answeredCount >= 28 && !isComplete && (
            <button type="button" className="btn btn-quiet" onClick={onFinish}>
              Preview Current 3D Map
            </button>
          )}

          {page < totalPages - 1 ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setPage((p) => Math.min(totalPages - 1, p + 1));
                setFocusedItemIdx(0);
              }}
            >
              <span>Next Page</span>
              <ArrowRight size={15} />
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onFinish} disabled={answeredCount === 0}>
              <CheckCircle2 size={15} />
              <span>{isComplete ? 'Generate My 3D TGA Tower' : 'View Scored 3D Tower'}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
