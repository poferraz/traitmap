export type LlmProviderId = 'gemini' | 'openai' | 'anthropic' | 'openrouter' | 'custom';

export interface ProviderConfig {
  provider: LlmProviderId;
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export interface KeyStoreState {
  persistInLocalStorage: boolean;
  activeProvider: LlmProviderId;
  providers: Record<LlmProviderId, { apiKey: string; model: string; baseUrl: string }>;
}

export const PROVIDER_DEFAULTS: Record<
  LlmProviderId,
  { label: string; defaultModel: string; models: string[]; defaultBaseUrl: string; requiresKey: boolean }
> = {
  gemini: {
    label: 'Google Gemini (Interactions API + Nano Banana 3)',
    defaultModel: 'gemini-4-hydrogen',
    models: ['gemini-4-hydrogen', 'gemini-4-neon', 'gemini-3.5-flash-lite'],
    defaultBaseUrl: 'https://generativelanguage.googleapis.com',
    requiresKey: true,
  },
  openai: {
    label: 'OpenAI',
    defaultModel: 'gpt-4.1-mini',
    models: ['gpt-4.1-mini', 'gpt-4.1', 'gpt-4o'],
    defaultBaseUrl: 'https://api.openai.com/v1',
    requiresKey: true,
  },
  anthropic: {
    label: 'Anthropic Claude',
    defaultModel: 'claude-sonnet-4-20250514',
    models: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-latest'],
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    requiresKey: true,
  },
  openrouter: {
    label: 'OpenRouter',
    defaultModel: 'google/gemini-2.5-flash',
    models: ['google/gemini-2.5-flash', 'anthropic/claude-sonnet-4', 'openai/gpt-4.1-mini'],
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    requiresKey: true,
  },
  custom: {
    label: 'Custom OpenAI-Compatible (Ollama / LM Studio / Groq)',
    defaultModel: 'llama3.2',
    models: ['llama3.2', 'qwen2.5:14b', 'deepseek-chat'],
    defaultBaseUrl: 'http://localhost:11434/v1',
    requiresKey: false,
  },
};
