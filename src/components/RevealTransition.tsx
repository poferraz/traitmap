import { useEffect, useState } from 'react';
import { CheckCircle2, Layers } from 'lucide-react';

interface RevealTransitionProps {
  answeredCount: number;
  onComplete: () => void;
}

const STEPS = [
  'Standardizing your 28 narrow facets against N = 149,337',
  'Computing your 6 broad traits via EGAnet simple loadings',
  'Assembling your 3-tier interactive 3D personality tower',
];

export function RevealTransition({ answeredCount, onComplete }: RevealTransitionProps) {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const t = window.setTimeout(onComplete, 180);
      return () => window.clearTimeout(t);
    }

    const t1 = window.setTimeout(() => setStepIdx(1), 420);
    const t2 = window.setTimeout(() => setStepIdx(2), 860);
    const t3 = window.setTimeout(onComplete, 1380);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [onComplete]);

  return (
    <section className="reveal-wrap" aria-live="polite">
      <div className="atlas-card reveal-card">
        <div className="reveal-badge">
          <Layers size={18} />
        </div>
        <h1 className="display-head" style={{ fontSize: 'var(--text-2xl)' }}>
          Building your TraitMap
        </h1>
        <p className="reveal-sub tabular">
          Deterministic local scoring across {answeredCount} items — zero server upload.
        </p>

        <ul className="reveal-checklist">
          {STEPS.map((label, idx) => {
            const done = idx <= stepIdx;
            return (
              <li key={label} className={`reveal-step ${done ? 'is-done' : ''}`}>
                <CheckCircle2 size={16} />
                <span>{label}</span>
              </li>
            );
          })}
        </ul>

        <button type="button" className="btn btn-quiet" onClick={onComplete}>
          <span>Skip to 3D Map</span>
        </button>
      </div>
    </section>
  );
}
