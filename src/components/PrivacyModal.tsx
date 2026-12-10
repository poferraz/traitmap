import { Download, ShieldAlert, Trash2, X } from 'lucide-react';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
  answeredCount: number;
  onExportJson: () => void;
  onEraseAll: () => void;
}

export function PrivacyModal({
  isOpen,
  onClose,
  answeredCount,
  onExportJson,
  onEraseAll,
}: PrivacyModalProps) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="privacy-modal-title">
      <div className="modal-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
          <h2 id="privacy-modal-title" className="display-head" style={{ fontSize: 'var(--text-xl)' }}>
            Privacy, Ethics & Local Data
          </h2>
          <button type="button" className="btn btn-quiet" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <div className="clear-well" style={{ padding: 'var(--space-md)', marginBottom: 'var(--space-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', fontWeight: 500, marginBottom: 'var(--space-xs)' }}>
            <ShieldAlert size={16} style={{ color: 'var(--color-accent)' }} />
            <span>Educational Self-Exploration Only</span>
          </div>
          <p style={{ fontSize: 'var(--text-sm)', lineHeight: 1.6, color: 'var(--color-ink-2)', margin: 0 }}>
            Taxonomic Graph Analysis (TGA) is a quantitative personality research model estimated from general-population
            surveys. High or low percentiles on facets such as Anxiety, Anger, Manipulativeness, Recklessness, or Disinhibition
            describe everyday behavioral tendencies, never a psychiatric diagnosis or clinical assessment.
          </p>
        </div>

        <div style={{ fontSize: 'var(--text-sm)', lineHeight: 1.6, color: 'var(--color-ink-2)', marginBottom: 'var(--space-lg)' }}>
          <p style={{ marginTop: 0 }}>
            <strong>Local-first storage:</strong> Your {answeredCount} saved Likert responses live strictly inside your browser&apos;s{' '}
            <code>localStorage</code>. No account is created and no answers are sent to any server.
          </p>
          <p style={{ marginBottom: 0 }}>
            <strong>BYOK AI boundary:</strong> If you use the optional AI Reflection panel, only anonymized numeric
            percentiles and detected trait synergies/tensions are sent directly from your browser to the LLM provider you
            configured, never raw item answers.
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 'var(--space-sm)', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={onExportJson}>
            <Download size={15} />
            <span>Export Local JSON</span>
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              onEraseAll();
              onClose();
            }}
          >
            <Trash2 size={15} />
            <span>Erase All Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
