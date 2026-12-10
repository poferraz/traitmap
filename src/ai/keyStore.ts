import { KeyStoreState, LlmProviderId, PROVIDER_DEFAULTS } from './types';

const STORE_KEY = 'tga_byok_keys_v1';

export function createDefaultKeyStore(): KeyStoreState {
  return {
    persistInLocalStorage: false,
    activeProvider: 'gemini',
    providers: {
      gemini: {
        apiKey: '',
        model: PROVIDER_DEFAULTS.gemini.defaultModel,
        baseUrl: PROVIDER_DEFAULTS.gemini.defaultBaseUrl,
      },
      openai: {
        apiKey: '',
        model: PROVIDER_DEFAULTS.openai.defaultModel,
        baseUrl: PROVIDER_DEFAULTS.openai.defaultBaseUrl,
      },
      anthropic: {
        apiKey: '',
        model: PROVIDER_DEFAULTS.anthropic.defaultModel,
        baseUrl: PROVIDER_DEFAULTS.anthropic.defaultBaseUrl,
      },
      openrouter: {
        apiKey: '',
        model: PROVIDER_DEFAULTS.openrouter.defaultModel,
        baseUrl: PROVIDER_DEFAULTS.openrouter.defaultBaseUrl,
      },
      custom: {
        apiKey: '',
        model: PROVIDER_DEFAULTS.custom.defaultModel,
        baseUrl: PROVIDER_DEFAULTS.custom.defaultBaseUrl,
      },
    },
  };
}

export function loadKeyStore(): KeyStoreState {
  const defaults = createDefaultKeyStore();
  try {
    const rawSession = window.sessionStorage.getItem(STORE_KEY);
    const rawLocal = window.localStorage.getItem(STORE_KEY);
    const raw = rawSession ?? rawLocal;
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<KeyStoreState>;
    const merged = {
      ...defaults,
      ...parsed,
      providers: {
        ...defaults.providers,
        ...(parsed.providers ?? {}),
      },
    };
    return merged;
  } catch {
    return defaults;
  }
}

export function saveKeyStore(state: KeyStoreState): void {
  const json = JSON.stringify(state);
  try {
    window.sessionStorage.setItem(STORE_KEY, json);
    if (state.persistInLocalStorage) {
      window.localStorage.setItem(STORE_KEY, json);
    } else {
      window.localStorage.removeItem(STORE_KEY);
    }
  } catch {
    // Ignore storage errors cleanly
  }
}

export function clearKeyStore(): KeyStoreState {
  try {
    window.sessionStorage.removeItem(STORE_KEY);
    window.localStorage.removeItem(STORE_KEY);
  } catch {
    // Ignore
  }
  return createDefaultKeyStore();
}

export function hasProviderKey(store: KeyStoreState, provider: LlmProviderId): boolean {
  if (!PROVIDER_DEFAULTS[provider].requiresKey) {
    return store.providers[provider].baseUrl.trim().length > 0;
  }
  return store.providers[provider].apiKey.trim().length > 0;
}
