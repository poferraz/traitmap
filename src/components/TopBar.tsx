import { KeyRound, Layers, Network, ShieldCheck, Sparkles, ClipboardList } from 'lucide-react';

export type AppView = 'overview' | 'assessment' | 'network' | 'ai';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  hasProfile: boolean;
  hasActiveKey: boolean;
  onOpenByok: () => void;
  onOpenPrivacy: () => void;
}

export function TopBar({
  activeView,
  onNavigate,
  hasProfile,
  hasActiveKey,
  onOpenByok,
  onOpenPrivacy,
}: TopBarProps) {
  return (
    <header className="refract-topbar">
      <div className="refract-topbar-inner">
        <button
          type="button"
          className="wordmark"
          onClick={() => onNavigate('overview')}
          aria-label="Go to overview"
        >
          <span className="wordmark-mark" aria-hidden="true">
            <Layers size={16} />
          </span>
          <span>TGA Personality Atlas</span>
        </button>

        <nav className="nav-tabs" aria-label="Primary sections">
          <button
            type="button"
            className={`nav-tab ${activeView === 'overview' ? 'is-active' : ''}`}
            onClick={() => onNavigate('overview')}
          >
            <Layers size={15} />
            <span>Overview</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeView === 'assessment' ? 'is-active' : ''}`}
            onClick={() => onNavigate('assessment')}
          >
            <ClipboardList size={15} />
            <span>Assessment</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeView === 'network' ? 'is-active' : ''}`}
            onClick={() => onNavigate('network')}
            disabled={!hasProfile}
          >
            <Network size={15} />
            <span>3D Network</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeView === 'ai' ? 'is-active' : ''}`}
            onClick={() => onNavigate('ai')}
            disabled={!hasProfile}
          >
            <Sparkles size={15} />
            <span>AI Reflection</span>
          </button>
        </nav>

        <div className="nav-actions">
          <button type="button" className="btn btn-quiet" onClick={onOpenByok}>
            <KeyRound size={15} />
            <span>{hasActiveKey ? 'API Keys (Ready)' : 'BYOK Keys'}</span>
          </button>
          <button type="button" className="btn btn-quiet" onClick={onOpenPrivacy}>
            <ShieldCheck size={15} />
            <span>Privacy & Data</span>
          </button>
        </div>
      </div>
    </header>
  );
}
