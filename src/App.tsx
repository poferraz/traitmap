import { useEffect, useMemo, useState } from 'react';
import modelJson from './data/tga-model.json';
import { DEMO_PERSONAS } from './data/demo-personas';
import { scoreAssessment } from './engine/scoring';
import { clearPersistedState, loadPersistedState, savePersistedState } from './engine/storage';
import { clearKeyStore, hasProviderKey, loadKeyStore, saveKeyStore } from './ai/keyStore';
import type { KeyStoreState } from './ai/types';
import type { AssessmentMode, TgaModel } from './types/tga';
import { TopBar, type AppView } from './components/TopBar';
import { OverviewScreen } from './components/OverviewScreen';
import { AssessmentScreen } from './components/AssessmentScreen';
import { NetworkWorkspace } from './components/NetworkWorkspace';
import { AiReflectionPanel } from './components/AiReflectionPanel';
import { ByokModal } from './components/ByokModal';
import { StudioPosterModal } from './components/StudioPosterModal';
import { PrivacyModal } from './components/PrivacyModal';

const MODEL = modelJson as unknown as TgaModel;

export function App() {
  const initialSaved = useMemo(() => loadPersistedState(), []);

  const [activeView, setActiveView] = useState<AppView>('overview');
  const [mode, setMode] = useState<AssessmentMode>(initialSaved?.mode ?? 'short');
  const [userAnswers, setUserAnswers] = useState<Record<string, number>>(initialSaved?.answers ?? {});
  const [activeDemoId, setActiveDemoId] = useState<string | null>(initialSaved?.activeDemoId ?? null);

  const [keyStore, setKeyStore] = useState<KeyStoreState>(() => loadKeyStore());
  const [byokOpen, setByokOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [snapshotDataUrl, setSnapshotDataUrl] = useState('');

  // Persist user progress locally (never store demo persona answers over real answers)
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

  const handleStartAssessment = (nextMode: AssessmentMode, resetExisting: boolean) => {
    setActiveDemoId(null);
    setMode(nextMode);
    if (resetExisting) setUserAnswers({});
    setActiveView('assessment');
  };

  const handleSelectDemo = (demoId: string) => {
    setActiveDemoId(demoId);
    setActiveView('network');
  };

  const handleAnswer = (itemId: string, value: number) => {
    setActiveDemoId(null);
    setUserAnswers((prev) => ({ ...prev, [itemId]: value }));
  };

  const handleUpgradeToFull = () => {
    setActiveDemoId(null);
    setMode('full');
    setActiveView('assessment');
  };

  const handleEraseAll = () => {
    clearPersistedState();
    setUserAnswers({});
    setActiveDemoId(null);
    setMode('short');
    setKeyStore(clearKeyStore());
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
    a.download = 'tga-personality-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="refract-shell">
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        hasProfile={hasProfile}
        hasActiveKey={hasProviderKey(keyStore, keyStore.activeProvider)}
        onOpenByok={() => setByokOpen(true)}
        onOpenPrivacy={() => setPrivacyOpen(true)}
      />

      <main className="app-main">
        {activeView === 'overview' && (
          <OverviewScreen
            model={MODEL}
            savedAnsweredCount={savedUserAnswerCount}
            savedMode={mode}
            activeDemoName={
              activeDemoId ? (DEMO_PERSONAS.find((d) => d.id === activeDemoId)?.label ?? null) : null
            }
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

        {activeView === 'assessment' && (
          <AssessmentScreen
            model={MODEL}
            mode={mode}
            answers={userAnswers}
            onAnswer={handleAnswer}
            onUpgradeToFull={handleUpgradeToFull}
            onReset={() => setUserAnswers({})}
            onFinish={() => setActiveView('network')}
            onBackToOverview={() => setActiveView('overview')}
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
            onOpenAiTab={() => setActiveView('ai')}
            onOpenStudio={(dataUrl) => {
              setSnapshotDataUrl(dataUrl);
              setStudioOpen(true);
            }}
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
            Educational self-exploration only, not clinical diagnosis. Based on Samo, Garrido, Abad, Golino, McAbee, &amp;
            Christensen (2025), European Journal of Personality (CC-BY 4.0) and public-domain IPIP-NEO items.
          </span>
          <span>Local-first browser scoring, zero server data retention</span>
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
