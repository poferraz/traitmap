import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, List, RotateCcw, Sparkles, Square } from 'lucide-react';
import { getAxisInkVar, getAxisSoftVar, getConstructLabel } from '../data/labels';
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
  { value: 3, label: 'Neither accurate nor inaccurate' },
  { value: 4, label: 'Moderately accurate' },
  { value: 5, label: 'Very accurate' },
];

const MILESTONES: Array<{ threshold: number; message: string }> = [
  { threshold: 0.9, message: 'Almost there — final stretch to your personal 3D tower.' },
  { threshold: 0.75, message: '75% complete — your 28 narrow facets are locking into focus.' },
  { threshold: 0.5, message: 'Halfway mark — your 6 core traits are taking shape.' },
  { threshold: 0.25, message: 'Strong start — 25% mapped locally on your device.' },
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
  const queueItems = useMemo<TgaItem[]>(() => {
    return mode === 'short' ? model.items.filter((it) => it.isShortForm) : model.items;
  }, [model.items, mode]);

  const totalItems = queueItems.length;
  const answeredCount = queueItems.filter((it) => typeof answers[it.id] === 'number').length;
  const progressRatio = totalItems > 0 ? answeredCount / totalItems : 0;
  const isComplete = answeredCount === totalItems;

  const firstUnansweredIdx = useMemo(() => {
    const idx = queueItems.findIndex((it) => typeof answers[it.id] !== 'number');
    return idx < 0 ? Math.max(0, totalItems - 1) : idx;
  }, [queueItems, answers, totalItems]);

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : true
  );
  const [layoutStyle, setLayoutStyle] = useState<'focus' | 'list'>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 768 ? 'focus' : 'focus'
  );
  const [currentIdx, setCurrentIdx] = useState<number>(firstUnansweredIdx);
  const [listPage, setListPage] = useState<number>(() => Math.floor(firstUnansweredIdx / ITEMS_PER_PAGE));
  const [justSelected, setJustSelected] = useState<number | null>(null);
  const autoAdvanceTimer = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimer.current !== null) window.clearTimeout(autoAdvanceTimer.current);
    };
  }, []);

  useEffect(() => {
    if (currentIdx >= totalItems) setCurrentIdx(Math.max(0, totalItems - 1));
  }, [currentIdx, totalItems]);

  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
  const effectiveLayout = isMobileViewport ? 'focus' : layoutStyle;
  const currentItem = queueItems[currentIdx];
  const pageItems = queueItems.slice(listPage * ITEMS_PER_PAGE, (listPage + 1) * ITEMS_PER_PAGE);

  const remainingItems = Math.max(0, totalItems - answeredCount);
  const estMinutesLeft = Math.max(1, Math.ceil((remainingItems * 5) / 60));

  const activeMilestone = MILESTONES.find((m) => progressRatio >= m.threshold && !isComplete) ?? null;

  const handleSelectFocusAnswer = (item: TgaItem, value: number) => {
    onAnswer(item.id, value);
    setJustSelected(value);
    if (autoAdvanceTimer.current !== null) window.clearTimeout(autoAdvanceTimer.current);

    if (currentIdx < totalItems - 1) {
      autoAdvanceTimer.current = window.setTimeout(() => {
        setCurrentIdx((idx) => Math.min(totalItems - 1, idx + 1));
        setJustSelected(null);
      }, 170);
    } else {
      autoAdvanceTimer.current = window.setTimeout(() => {
        setJustSelected(null);
      }, 220);
    }
  };

  // Keyboard shortcuts for desktop speed (1-5 answers & advances; ArrowLeft/Right navigates)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (effectiveLayout === 'focus' && currentItem) {
        if (e.key >= '1' && e.key <= '5') {
          e.preventDefault();
          handleSelectFocusAnswer(currentItem, Number(e.key));
        } else if (e.key === 'ArrowRight' && currentIdx < totalItems - 1) {
          e.preventDefault();
          setCurrentIdx((idx) => idx + 1);
        } else if (e.key === 'ArrowLeft' && currentIdx > 0) {
          e.preventDefault();
          setCurrentIdx((idx) => idx - 1);
        }
      } else if (effectiveLayout === 'list') {
        if (e.key === 'ArrowRight' && listPage < totalPages - 1) {
          e.preventDefault();
          setListPage((p) => p + 1);
        } else if (e.key === 'ArrowLeft' && listPage > 0) {
          e.preventDefault();
          setListPage((p) => p - 1);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  const metaLabel = currentItem ? getConstructLabel(currentItem.metaTraitId) : null;
  const currentSelectedVal = currentItem ? (justSelected ?? answers[currentItem.id]) : undefined;

  return (
    <section className="assessment-wrap" aria-labelledby="assessment-title">
      {/* Sticky Top Progress Header */}
      <div className="atlas-card assessment-header">
        <div className="assessment-header-top">
          <button type="button" className="btn btn-quiet" onClick={onBackToOverview}>
            <ArrowLeft size={15} />
            <span>Exit</span>
          </button>

          <div className="assessment-counter tabular">
            <span>{answeredCount}/{totalItems}</span>
            <span className="dot-sep" aria-hidden="true">·</span>
            <span>{isComplete ? 'Ready to map' : `~${estMinutesLeft} min left`}</span>
          </div>

          <div className="assessment-header-actions">
            {!isMobileViewport && (
              <div className="segmented-mini" role="group" aria-label="Question layout">
                <button
                  type="button"
                  className={`seg-btn ${effectiveLayout === 'focus' ? 'is-active' : ''}`}
                  onClick={() => setLayoutStyle('focus')}
                  title="Single-card focus"
                >
                  <Square size={13} />
                  <span>Focus</span>
                </button>
                <button
                  type="button"
                  className={`seg-btn ${effectiveLayout === 'list' ? 'is-active' : ''}`}
                  onClick={() => {
                    setListPage(Math.floor(currentIdx / ITEMS_PER_PAGE));
                    setLayoutStyle('list');
                  }}
                  title="Multi-item page"
                >
                  <List size={13} />
                  <span>List</span>
                </button>
              </div>
            )}
            {answeredCount > 0 && (
              <button type="button" className="btn btn-quiet" onClick={onReset} title="Clear saved answers">
                <RotateCcw size={14} />
                <span className="hide-mobile">Reset</span>
              </button>
            )}
          </div>
        </div>

        <div
          className="progress-track"
          role="progressbar"
          aria-valuenow={Math.round(progressRatio * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="progress-fill" style={{ transform: `scaleX(${Math.max(0.02, progressRatio)})` }} />
        </div>

        {activeMilestone && (
          <div className="milestone-nudge" role="status">
            <Sparkles size={13} />
            <span>{activeMilestone.message}</span>
          </div>
        )}
      </div>

      {/* Single-Statement Focus Mode (Mobile Default + Clean Desktop Option) */}
      {effectiveLayout === 'focus' && currentItem && (
        <div className="atlas-card focus-question-card">
          <div className="focus-card-meta">
            <span
              className="axis-pill"
              style={{
                backgroundColor: getAxisSoftVar(currentItem.metaTraitId),
                color: getAxisInkVar(currentItem.metaTraitId),
              }}
            >
              {metaLabel?.consumerName} · Item {currentIdx + 1} of {totalItems}
            </span>
            <span className="focus-hint hide-mobile">Keys 1–5 answer</span>
          </div>

          <h1 id="assessment-title" className="display-head focus-statement">
            &ldquo;{currentItem.text}&rdquo;
          </h1>
          <p className="focus-prompt">How accurately does this describe you in general?</p>

          <div className="likert-stack" role="radiogroup" aria-label={currentItem.text}>
            {LIKERT_OPTIONS.map((opt) => {
              const active = currentSelectedVal === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`likert-row-btn ${active ? 'is-selected' : ''}`}
                  style={
                    active
                      ? {
                          backgroundColor: getAxisSoftVar(currentItem.metaTraitId),
                          borderColor: `var(--color-meta-${currentItem.metaTraitId === 'm_1' ? 1 : currentItem.metaTraitId === 'm_2' ? 2 : 3})`,
                          color: getAxisInkVar(currentItem.metaTraitId),
                        }
                      : undefined
                  }
                  onClick={() => handleSelectFocusAnswer(currentItem, opt.value)}
                >
                  <span className="likert-row-label">{opt.label}</span>
                  <span className="likert-row-num tabular">{opt.value}</span>
                </button>
              );
            })}
          </div>

          <div className="focus-nav-footer">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((idx) => Math.max(0, idx - 1))}
            >
              <ArrowLeft size={15} />
              <span>Previous</span>
            </button>

            {answeredCount >= 28 && !isComplete && (
              <button type="button" className="btn btn-quiet" onClick={onFinish}>
                Preview Current Map
              </button>
            )}

            {currentIdx < totalItems - 1 && !isComplete ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setCurrentIdx((idx) => Math.min(totalItems - 1, idx + 1))}
              >
                <span>Next</span>
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={onFinish}
                disabled={answeredCount === 0}
              >
                <CheckCircle2 size={15} />
                <span>{isComplete ? 'Reveal My 3D Map' : 'View Scored Map'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Optional Multi-Item List Mode (Desktop only) */}
      {effectiveLayout === 'list' && (
        <>
          <h1 id="assessment-title" className="visually-hidden">
            {mode === 'short' ? 'Quick TGA Assessment' : 'Precision TGA Assessment'}
          </h1>
          <div className="atlas-well likert-legend">
            {LIKERT_OPTIONS.map((opt) => (
              <span key={opt.value} className="tabular">
                <strong>{opt.value}</strong> = {opt.label}
              </span>
            ))}
          </div>

          <div className="atlas-card">
            {pageItems.map((item, idx) => {
              const selectedVal = answers[item.id];
              return (
                <div key={item.id} className="item-row">
                  <div className="item-row-text">
                    <span className="tabular item-row-num">{listPage * ITEMS_PER_PAGE + idx + 1}.</span>
                    <span>{item.text}</span>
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
                          title={opt.label}
                          className={`likert-btn ${active ? 'is-selected' : ''}`}
                          onClick={() => onAnswer(item.id, opt.value)}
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

          <div className="focus-nav-footer">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={listPage === 0}
              onClick={() => setListPage((p) => Math.max(0, p - 1))}
            >
              <ArrowLeft size={15} />
              <span>Previous Page</span>
            </button>

            <div style={{ display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
              {answeredCount >= 28 && !isComplete && (
                <button type="button" className="btn btn-quiet" onClick={onFinish}>
                  Preview Current 3D Map
                </button>
              )}
              {listPage < totalPages - 1 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setListPage((p) => Math.min(totalPages - 1, p + 1))}
                >
                  <span>Next Page</span>
                  <ArrowRight size={15} />
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={onFinish} disabled={answeredCount === 0}>
                  <CheckCircle2 size={15} />
                  <span>{isComplete ? 'Reveal My 3D Map' : 'View Scored Map'}</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}

      {mode === 'short' && (
        <div className="atlas-well upgrade-strip">
          <span>Want full 221-item precision? Your {answeredCount} answers carry over automatically.</span>
          <button type="button" className="chip" onClick={onUpgradeToFull}>
            <Sparkles size={13} />
            <span>Upgrade to 221 Items</span>
          </button>
        </div>
      )}
    </section>
  );
}
