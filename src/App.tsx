import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import modelJson from './data/tga-model.json';
import { DEMO_PERSONAS } from './data/demo-personas';
import { buildShareableSummary } from './engine/insights';
import { scoreAssessment } from './engine/scoring';
import { clearPersistedState, loadPersistedState, savePersistedState } from './engine/storage';
import { clearKeyStore, hasProviderKey, loadKeyStore, saveKeyStore } from './ai/keyStore';
import type { KeyStoreState } from './ai/types';
import { getResolvedPalette } from './theme/palette';
import type { AssessmentMode, TgaModel } from './types/tga';
import { computeTowerLayout } from './viz/layout3d';
import { buildProfileSvg, svgToPngDataUrl } from './viz/svgExport';
import { TopBar, type AppView } from './components/TopBar';
import { OverviewScreen } from './components/OverviewScreen';
import { AssessmentScreen } from './components/AssessmentScreen';
import { RevealTransition } from './components/RevealTransition';
import { NetworkWorkspace } from './components/NetworkWorkspace';
import { ResultsSummaryView } from './components/ResultsSummaryView';
import { AiReflectionPanel } from './components/AiReflectionPanel';
import { ByokModal } from './components/ByokModal';
import { StudioPosterModal } from './components/StudioPosterModal';
import { PrivacyModal } from './components/PrivacyModal';

const MODEL = modelJson as unknown as TgaModel;

export function App() {
  const initialSaved = useMemo(() => loadPersistedState(), []);
  const palette = useMemo(() => getResolvedPalette(), []);
  const layout = useMemo(() => computeTowerLayout(MODEL), []);

  const [activeView, setActiveView] = useState<AppView>('overview');
  const [showReveal, setShowReveal] = useState(false);
  const [mode, setMode] = useState<AssessmentMode>(initialSaved?.mode ?? 'short');
  const [userAnswers, setUserAnswers] = useState<Record<string, number>>(initialSaved?.answers ?? {});
  const [activeDemoId, setActiveDemoId] = useState<string | null>(initialSaved?.activeDemoId ?? null);

  const [keyStore, setKeyStore] = useState<KeyStoreState>(() => loadKeyStore());
  const [byokOpen, setByokOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [snapshotDataUrl, setSnapshotDataUrl] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2800);
  }, []);

  useEffect(() => {
    savePersistedState({
      answers: userAnswers,
      mode,
      activeDemoId,
      updatedAt: new Date().toISOString(),
    });
  }, [userAnswers, mode, activeDemoId]);

  useEffect(() => {
    saveKeyStore(keyStore);
  }, [keyStore]);

  const effectiveAnswers = useMemo(() => {
    if (activeDemoId) {
      const demo = DEMO_PERSONAS.find((d) => d.id === activeDemoId);
      if (demo) return demo.buildAnswers(MODEL);
    }
    return userAnswers;
  }, [activeDemoId, userAnswers]);

  const effectiveMode: AssessmentMode = activeDemoId ? 'full' : mode;
  const profile = useMemo(
    () => scoreAssessment(effectiveAnswers, effectiveMode, MODEL),
    [effectiveAnswers, effectiveMode]
  );

  const savedUserAnswerCount = Object.keys(userAnswers).length;
  const hasProfile = activeDemoId !== null || savedUserAnswerCount > 0;
  const activeDemoLabel = activeDemoId
    ? (DEMO_PERSONAS.find((d) => d.id === activeDemoId)?.label ?? null)
    : null;

  const handleStartAssessment = (nextMode: AssessmentMode, resetExisting: boolean) => {
    setActiveDemoId(null);
    setMode(nextMode);
    if (resetExisting) setUserAnswers({});
    setShowReveal(false);
    setActiveView('assessment');
  };

  const handleSelectDemo = (demoId: string) => {
    setActiveDemoId(demoId);
    setShowReveal(false);
    setActiveView('network');
  };

  const handleAnswer = (itemId: string, value: number) => {
    setActiveDemoId(null);
    setUserAnswers((prev) => ({ ...prev, [itemId]: value }));
  };

  const handleUpgradeToFull = () => {
    setActiveDemoId(null);
    setMode('full');
    setShowReveal(false);
    setActiveView('assessment');
  };

  const handleEraseAll = () => {
    clearPersistedState();
    setUserAnswers({});
    setActiveDemoId(null);
    setMode('short');
    setKeyStore(clearKeyStore());
    setShowReveal(false);
    setActiveView('overview');
  };

  const handleExportJson = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      mode: effectiveMode,
      activeDemoId,
      answers: effectiveAnswers,
      profile,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'traitmap-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportSvg = useCallback(() => {
    const svg = buildProfileSvg(MODEL, profile, layout, palette);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.download = 'traitmap-atlas.svg';
    a.href = url;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Vector SVG atlas downloaded.');
  }, [profile, layout, palette, showToast]);

  const handleExportPng = useCallback(
    async (explicitCanvas?: HTMLCanvasElement | null) => {
      try {
        const src = explicitCanvas ?? webglCanvasRef.current;
        let dataUrl: string | null = null;
        if (src) {
          const out = document.createElement('canvas');
          out.width = src.width;
          out.height = src.height;
          const ctx = out.getContext('2d');
          if (ctx) {
            ctx.drawImage(src, 0, 0);
            ctx.fillStyle = palette.ink;
            ctx.font = '600 22px "Funnel Display", sans-serif';
            ctx.fillText('TraitMap · TGA Persona Atlas', 32, 42);
            ctx.fillStyle = palette.muted;
            ctx.font = '400 14px "Funnel Sans", sans-serif';
            ctx.fillText(
              `Samo et al. (2025) · N = 149,337 · ${profile.mode === 'full' ? 'Precision 221-item' : 'Quick 84-item'}`,
              32,
              66
            );
            dataUrl = out.toDataURL('image/png');
          }
        }
        if (!dataUrl) {
          const svg = buildProfileSvg(MODEL, profile, layout, palette);
          dataUrl = await svgToPngDataUrl(svg, 1280, 940);
        }
        const a = document.createElement('a');
        a.download = 'traitmap-atlas.png';
        a.href = dataUrl;
        a.click();
        showToast('High-DPI PNG atlas downloaded.');
      } catch {
        showToast('Could not generate PNG; try SVG export.');
      }
    },
    [profile, layout, palette, showToast]
  );

  const handleCopySummary = useCallback(async () => {
    const summary = buildShareableSummary(MODEL, profile);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary);
      }
      showToast('Shareable summary copied to clipboard.');
    } catch {
      showToast('Summary prepared (clipboard blocked in preview).');
    }
  }, [profile, showToast]);

  return (
    <div className="atlas-shell">
      <TopBar
        activeView={activeView}
        onNavigate={(view) => {
          setShowReveal(false);
          setActiveView(view);
        }}
        hasProfile={hasProfile}
        hasActiveKey={hasProviderKey(keyStore, keyStore.activeProvider)}
        onOpenByok={() => setByokOpen(true)}
        onOpenPrivacy={() => setPrivacyOpen(true)}
        onOpenSampleDemo={() => handleSelectDemo(DEMO_PERSONAS[0]?.id ?? '')}
      />

      {toastMessage && activeView !== 'summary' && (
        <div className="floating-toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}

      <main className="app-main">
        {activeView === 'overview' && (
          <OverviewScreen
            model={MODEL}
            savedAnsweredCount={savedUserAnswerCount}
            savedMode={mode}
            activeDemoName={activeDemoLabel}
            demoPersonas={DEMO_PERSONAS.map(({ id, label, summary }) => ({ id, label, summary }))}
            onStartAssessment={handleStartAssessment}
            onResumeAssessment={() => {
              setActiveDemoId(null);
              setActiveView('assessment');
            }}
            onSelectDemo={handleSelectDemo}
            onOpenExistingMap={() => {
              setActiveDemoId(null);
              setActiveView('network');
            }}
          />
        )}

        {activeView === 'assessment' && !showReveal && (
          <AssessmentScreen
            model={MODEL}
            mode={mode}
            answers={userAnswers}
            onAnswer={handleAnswer}
            onUpgradeToFull={handleUpgradeToFull}
            onReset={() => setUserAnswers({})}
            onFinish={() => setShowReveal(true)}
            onBackToOverview={() => setActiveView('overview')}
          />
        )}

        {activeView === 'assessment' && showReveal && (
          <RevealTransition
            answeredCount={profile.answeredCount}
            onComplete={() => {
              setShowReveal(false);
              setActiveView('network');
            }}
          />
        )}

        {activeView === 'network' && hasProfile && (
          <NetworkWorkspace
            model={MODEL}
            profile={profile}
            answers={effectiveAnswers}
            activeDemoId={activeDemoId}
            demoPersonas={DEMO_PERSONAS.map(({ id, label }) => ({ id, label }))}
            onSelectDemo={handleSelectDemo}
            onUpgradeToFull={handleUpgradeToFull}
            onOpenSummary={() => setActiveView('summary')}
            onOpenAiTab={() => setActiveView('ai')}
            onOpenStudio={(dataUrl) => {
              setSnapshotDataUrl(dataUrl);
              setStudioOpen(true);
            }}
            onExportPng={(canvas) => void handleExportPng(canvas)}
            onExportSvg={handleExportSvg}
            onCopySummary={() => void handleCopySummary()}
            onWebglCanvasChange={(canvas) => {
              webglCanvasRef.current = canvas;
            }}
          />
        )}

        {activeView === 'summary' && hasProfile && (
          <ResultsSummaryView
            model={MODEL}
            profile={profile}
            activeDemoLabel={activeDemoLabel}
            toastMessage={toastMessage}
            onBackToMap={() => setActiveView('network')}
            onInspectNode={() => setActiveView('network')}
            onExportPng={() => void handleExportPng()}
            onExportSvg={handleExportSvg}
            onCopySummary={() => void handleCopySummary()}
            onUpgradeToFull={handleUpgradeToFull}
            onOpenAiTab={() => setActiveView('ai')}
            onEraseData={handleEraseAll}
          />
        )}

        {activeView === 'ai' && hasProfile && (
          <AiReflectionPanel
            model={MODEL}
            profile={profile}
            keyStore={keyStore}
            onOpenByok={() => setByokOpen(true)}
          />
        )}
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>
            Educational self-reflection only, not clinical diagnosis. Based on Samo, Garrido, Abad, Golino, McAbee, &amp;
            Christensen (2025), European Journal of Personality (CC-BY 4.0) and public-domain IPIP-NEO items.
          </span>
          <span>100% local scoring · Zero server retention</span>
        </div>
      </footer>

      <ByokModal
        isOpen={byokOpen}
        store={keyStore}
        onUpdateStore={setKeyStore}
        onClearKeys={() => setKeyStore(clearKeyStore())}
        onClose={() => setByokOpen(false)}
      />

      <StudioPosterModal
        isOpen={studioOpen}
        onClose={() => setStudioOpen(false)}
        geminiApiKey={keyStore.providers.gemini.apiKey}
        snapshotDataUrl={snapshotDataUrl}
        model={MODEL}
        profile={profile}
        onOpenByok={() => {
          setStudioOpen(false);
          setByokOpen(true);
        }}
      />

      <PrivacyModal
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        answeredCount={savedUserAnswerCount}
        onExportJson={handleExportJson}
        onEraseAll={handleEraseAll}
      />
    </div>
  );
}

export default App;
