import { useState } from 'react';
import { CheckCircle2, KeyRound, Trash2, X } from 'lucide-react';
import { PROVIDER_DEFAULTS, type KeyStoreState, type LlmProviderId } from '../ai/types';
import { testProviderConnection } from '../ai/router';

interface ByokModalProps {
  isOpen: boolean;
  store: KeyStoreState;
  onUpdateStore: (next: KeyStoreState) => void;
  onClearKeys: () => void;
  onClose: () => void;
}

const PROVIDER_ORDER: LlmProviderId[] = ['gemini', 'openai', 'anthropic', 'openrouter', 'custom'];

export function ByokModal({ isOpen, store, onUpdateStore, onClearKeys, onClose }: ByokModalProps) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  if (!isOpen) return null;

  const active = store.activeProvider;
  const activeCfg = store.providers[active];
  const meta = PROVIDER_DEFAULTS[active];

  const updateActiveProviderField = (field: 'apiKey' | 'model' | 'baseUrl', value: string) => {
    onUpdateStore({
      ...store,
      providers: {
        ...store.providers,
        [active]: {
          ...activeCfg,
          [field]: value,
        },
      },
    });
    setTestResult(null);
    setTestError(null);
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    setTestError(null);
    try {
      const reply = await testProviderConnection({
        provider: active,
        apiKey: activeCfg.apiKey,
        model: activeCfg.model,
        baseUrl: activeCfg.baseUrl,
      });
      setTestResult(`Connected cleanly (${reply.slice(0, 40)})`);
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'Connection failed.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="byok-title">
      <div className="modal-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)' }}>
            <KeyRound size={18} style={{ color: 'var(--color-accent)' }} />
            <h2 id="byok-title" className="display-head" style={{ fontSize: 'var(--text-xl)' }}>
              BYOK Multi-Provider LLM Router
            </h2>
          </div>
          <button type="button" className="btn btn-quiet" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', lineHeight: 1.55, marginTop: 0 }}>
          Bring your own API key for any LLM provider. Calls go directly from your browser to the provider you choose,
          never through our server. Nano Banana 3 studio exports specifically require a paid-tier Google Gemini key.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: 'var(--space-md)' }}>
          {PROVIDER_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              className={`chip ${active === id ? 'is-active' : ''}`}
              onClick={() => {
                onUpdateStore({ ...store, activeProvider: id });
                setTestResult(null);
                setTestError(null);
              }}
            >
              <span>{id === 'gemini' ? 'Google Gemini' : id === 'openai' ? 'OpenAI' : id === 'anthropic' ? 'Anthropic' : id === 'openrouter' ? 'OpenRouter' : 'Custom / Local'}</span>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: 'var(--text-sm)' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-ink)' }}>
              {meta.label} API Key {meta.requiresKey ? '' : '(optional for local Ollama/LM Studio)'}
            </span>
            <input
              type="password"
              className="field-input"
              placeholder={meta.requiresKey ? 'Paste your API key...' : 'Optional bearer token'}
              value={activeCfg.apiKey}
              onChange={(e) => updateActiveProviderField('apiKey', e.target.value)}
              autoComplete="off"
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: 'var(--text-sm)' }}>
            <span style={{ fontWeight: 500, color: 'var(--color-ink)' }}>Model ID</span>
            <input
              type="text"
              className="field-input"
              list={`models-${active}`}
              value={activeCfg.model}
              onChange={(e) => updateActiveProviderField('model', e.target.value)}
            />
            <datalist id={`models-${active}`}>
              {meta.models.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </label>

          {(active === 'custom' || active === 'openrouter' || active === 'openai' || active === 'anthropic') && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: 'var(--text-sm)' }}>
              <span style={{ fontWeight: 500, color: 'var(--color-ink)' }}>API Base URL</span>
              <input
                type="url"
                className="field-input"
                value={activeCfg.baseUrl}
                onChange={(e) => updateActiveProviderField('baseUrl', e.target.value)}
              />
            </label>
          )}

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)', marginTop: '4px' }}>
            <input
              type="checkbox"
              checked={store.persistInLocalStorage}
              onChange={(e) => onUpdateStore({ ...store, persistInLocalStorage: e.target.checked })}
            />
            <span>Remember keys across browser restarts (unchecked = sessionStorage only, cleared on tab close)</span>
          </label>
        </div>

        {testResult && (
          <div className="clear-well" style={{ padding: 'var(--space-sm)', marginTop: 'var(--space-md)', color: 'var(--color-success)', fontSize: 'var(--text-sm)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <CheckCircle2 size={15} />
            <span>{testResult}</span>
          </div>
        )}
        {testError && (
          <div className="clear-well" style={{ padding: 'var(--space-sm)', marginTop: 'var(--space-md)', color: 'var(--color-error)', fontSize: 'var(--text-sm)' }}>
            {testError}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-sm)', marginTop: 'var(--space-lg)', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
            <button type="button" className="btn btn-secondary" onClick={handleTest} disabled={testing}>
              <span>{testing ? 'Testing...' : 'Test Connection'}</span>
            </button>
            <button type="button" className="btn btn-quiet" onClick={onClearKeys}>
              <Trash2 size={14} />
              <span>Clear Keys</span>
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
