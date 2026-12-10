import type { AssessmentMode } from '../types/tga';

const STORAGE_KEY = 'tga_persona_atlas_state_v1';

export interface PersistedState {
  answers: Record<string, number>;
  mode: AssessmentMode;
  activeDemoId: string | null;
  updatedAt: string;
}

export function loadPersistedState(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.answers) return null;
    return {
      answers: parsed.answers,
      mode: parsed.mode === 'full' ? 'full' : 'short',
      activeDemoId: typeof parsed.activeDemoId === 'string' ? parsed.activeDemoId : null,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function clearPersistedState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
