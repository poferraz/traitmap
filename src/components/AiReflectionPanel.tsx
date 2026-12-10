import { useMemo, useRef, useState } from 'react';
import { Eye, KeyRound, Send, Sparkles, Square } from 'lucide-react';
import type { ProfileResult, TgaModel } from '../types/tga';
import { PROVIDER_DEFAULTS, type KeyStoreState } from '../ai/types';
import { hasProviderKey } from '../ai/keyStore';
import { streamReflection } from '../ai/router';
import {
  TGA_SYSTEM_INSTRUCTION,
  buildAnonymizedPayload,
  buildPatternsPrompt,
  buildProfileBriefPrompt,
  buildQuestionPrompt,
} from '../ai/prompts';

interface AiReflectionPanelProps {
  model: TgaModel;
  profile: ProfileResult;
  keyStore: KeyStoreState;
  onOpenByok: () => void;
}

export function AiReflectionPanel({ model, profile, keyStore, onOpenByok }: AiReflectionPanelProps) {
  const payload = useMemo(() => buildAnonymizedPayload(profile, model), [profile, model]);
  const active = keyStore.activeProvider;
  const activeCfg = keyStore.providers[active];
  const keyReady = hasProviderKey(keyStore, active);

  const [showPayload, setShowPayload] = useState(false);
  const [question, setQuestion] = useState('');
  const [output, setOutput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const runPrompt = async (prompt: string) => {
    if (!keyReady) {
      onOpenByok();
      return;
    }
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setOutput('');
    setError(null);
    setStreaming(true);
    try {
      await streamReflection({
        config: {
          provider: active,
          apiKey: activeCfg.apiKey,
          model: activeCfg.model,
          baseUrl: activeCfg.baseUrl,
        },
        systemInstruction: TGA_SYSTEM_INSTRUCTION,
        userPrompt: prompt,
        signal: ctrl.signal,
        onChunk: (delta) => setOutput((prev) => prev + delta),
      });
    } catch (err) {
      if (!ctrl.signal.aborted) {
        setError(err instanceof Error ? err.message : 'Request failed.');
      }
    } finally {
      setStreaming(false);
    }
  };

  return (
    <section style={{ maxWidth: '920px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }} aria-labelledby="ai-title">
      <div className="clear-panel" style={{ padding: 'var(--space-lg)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
          <div>
            <h1 id="ai-title" className="display-head" style={{ fontSize: 'var(--text-2xl)' }}>
              Plain-English Profile Reflection
            </h1>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-muted)', marginTop: '4px' }}>
              Active router: {PROVIDER_DEFAULTS[active].label} ({activeCfg.model})
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
            <button type="button" className="chip" onClick={() => setShowPayload((v) => !v)}>
              <Eye size={14} />
              <span>{showPayload ? 'Hide Anonymized Payload' : 'Inspect Data Sent'}</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={onOpenByok}>
              <KeyRound size={15} />
              <span>{keyReady ? 'Switch Provider / Key' : 'Add BYOK API Key'}</span>
            </button>
          </div>
        </div>

        {showPayload && (
          <pre
            className="clear-well"
            style={{
              marginTop: 'var(--space-md)',
              padding: 'var(--space-md)',
              fontSize: 'var(--text-xs)',
              overflowX: 'auto',
              maxHeight: '240px',
              color: 'var(--color-ink-2)',
            }}
          >
            {JSON.stringify(payload, null, 2)}
          </pre>
        )}

        <div style={{ display: 'flex', gap: 'var(--space-xs)', flexWrap: 'wrap', marginTop: 'var(--space-md)' }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={streaming}
            onClick={() => runPrompt(buildProfileBriefPrompt(payload))}
          >
            <Sparkles size={15} />
            <span>Generate Profile Brief</span>
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={streaming}
            onClick={() => runPrompt(buildPatternsPrompt(payload))}
          >
            <span>Explain Synergies & Tensions</span>
          </button>
          {streaming && (
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => abortRef.current?.abort()}
            >
              <Square size={14} />
              <span>Stop</span>
            </button>
          )}
        </div>

        <form
          style={{ display: 'flex', gap: 'var(--space-xs)', marginTop: 'var(--space-md)' }}
          onSubmit={(e) => {
            e.preventDefault();
            if (question.trim()) runPrompt(buildQuestionPrompt(payload, question));
          }}
        >
          <input
            type="text"
            className="field-input"
            placeholder="Ask a grounded question about your map (e.g., How do my Intellect and Anxiety interact at work?)"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={streaming}
          />
          <button type="submit" className="btn btn-secondary" disabled={streaming || !question.trim()}>
            <Send size={15} />
            <span>Ask</span>
          </button>
        </form>
      </div>

      {error && (
        <div className="clear-panel" style={{ padding: 'var(--space-md)', borderColor: 'var(--color-error)', color: 'var(--color-error)', fontSize: 'var(--text-sm)' }}>
          {error}
        </div>
      )}

      {(output || streaming) && (
        <div className="clear-panel" style={{ padding: 'var(--space-xl)', lineHeight: 1.7, color: 'var(--color-ink)', whiteSpace: 'pre-wrap' }}>
          {output || 'Generating reflection...'}
        </div>
      )}
    </section>
  );
}
