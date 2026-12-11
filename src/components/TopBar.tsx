import { ClipboardList, FileBarChart2, KeyRound, Layers, Network, ShieldCheck, Sparkles } from 'lucide-react';

export type AppView = 'overview' | 'assessment' | 'network' | 'summary' | 'ai';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  hasProfile: boolean;
  hasActiveKey: boolean;
  onOpenByok: () => void;
  onOpenPrivacy: () => void;
  onOpenSampleDemo: () => void;
}

export function TopBar({
  activeView,
  onNavigate,
  hasProfile,
  hasActiveKey,
  onOpenByok,
  onOpenPrivacy,
  onOpenSampleDemo,
}: TopBarProps) {
  return (
    <header className="atlas-topbar">
      <div className="atlas-topbar-inner">
        <button
          type="button"
          className="wordmark"
          onClick={() => onNavigate('overview')}
          aria-label="TraitMap — TGA Persona Atlas landing"
        >
          <span className="wordmark-mark" aria-hidden="true">
            <Layers size={15} />
          </span>
          <span className="wordmark-text">TraitMap</span>
          <span className="tga-badge hide-mobile-xs">TGA</span>
        </button>

        <nav className="nav-tabs" aria-label="Primary sections">
          <button
            type="button"
            className={`nav-tab ${activeView === 'overview' ? 'is-active' : ''}`}
            onClick={() => onNavigate('overview')}
          >
            <Layers size={14} />
            <span>Landing</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeView === 'assessment' ? 'is-active' : ''}`}
            onClick={() => onNavigate('assessment')}
          >
            <ClipboardList size={14} />
            <span>Assessment</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeView === 'network' ? 'is-active' : ''}`}
            onClick={() => onNavigate('network')}
            disabled={!hasProfile}
          >
            <Network size={14} />
            <span>3D Map</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeView === 'summary' ? 'is-active' : ''}`}
            onClick={() => onNavigate('summary')}
            disabled={!hasProfile}
          >
            <FileBarChart2 size={14} />
            <span>Summary</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeView === 'ai' ? 'is-active' : ''}`}
            onClick={() => onNavigate('ai')}
            disabled={!hasProfile}
          >
            <Sparkles size={14} />
            <span>AI</span>
          </button>
        </nav>

        <div className="nav-actions">
          {!hasProfile && (
            <button type="button" className="btn btn-quiet hide-mobile-xs" onClick={onOpenSampleDemo}>
              <span>Sample Map</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-quiet btn-icon-label"
            onClick={onOpenByok}
            aria-label={hasActiveKey ? 'API Keys Ready' : 'BYOK Keys'}
            title={hasActiveKey ? 'API Keys Ready' : 'BYOK Keys'}
          >
            <KeyRound size={15} />
            <span className="hide-mobile">{hasActiveKey ? 'Keys Ready' : 'Keys'}</span>
          </button>
          <button
            type="button"
            className="btn btn-quiet btn-icon-label"
            onClick={onOpenPrivacy}
            aria-label="Privacy and Data"
            title="Privacy and Data"
          >
            <ShieldCheck size={15} />
            <span className="hide-mobile">Privacy</span>
          </button>
        </div>
      </div>
    </header>
  );
}
