import { GoogleGenAI } from '@google/genai';
import { PROVIDER_DEFAULTS, type ProviderConfig } from './types';

export interface StreamTextParams {
  config: ProviderConfig;
  systemInstruction: string;
  userPrompt: string;
  onChunk: (delta: string) => void;
  signal?: AbortSignal;
}

/**
 * Streams a plain-English personality reflection from the user's chosen BYOK provider.
 * Uses `@google/genai` Interactions API (`store: false`) for Gemini, or direct browser
 * fetch SSE streams for OpenAI, Anthropic, OpenRouter, and custom OpenAI-compatible APIs.
 */
export async function streamReflection(params: StreamTextParams): Promise<string> {
  const { config, systemInstruction, userPrompt, onChunk, signal } = params;
  const provider = config.provider;

  if (PROVIDER_DEFAULTS[provider].requiresKey && !config.apiKey.trim()) {
    throw new Error(`Please add your ${PROVIDER_DEFAULTS[provider].label} API key in BYOK Settings.`);
  }

  if (provider === 'gemini') {
    const client = new GoogleGenAI({ apiKey: config.apiKey.trim() });
    const stream = await client.interactions.create({
      model: config.model || PROVIDER_DEFAULTS.gemini.defaultModel,
      input: userPrompt,
      system_instruction: systemInstruction,
      stream: true,
      store: false,
    });

    let fullText = '';
    for await (const event of stream) {
      if (signal?.aborted) break;
      if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
        fullText += event.delta.text;
        onChunk(event.delta.text);
      }
    }
    return fullText;
  }

  if (provider === 'anthropic') {
    const baseUrl = (config.baseUrl || PROVIDER_DEFAULTS.anthropic.defaultBaseUrl).replace(/\/$/, '');
    const resp = await fetch(`${baseUrl}/messages`, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey.trim(),
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: config.model || PROVIDER_DEFAULTS.anthropic.defaultModel,
        max_tokens: 1400,
        stream: true,
        system: systemInstruction,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    if (!resp.ok) {
      throw new Error(`Anthropic error (${resp.status}): ${await safeReadError(resp)}`);
    }

    return await readSseStream(resp, (data) => {
      if (data?.type === 'content_block_delta' && data?.delta?.type === 'text_delta') {
        return String(data.delta.text ?? '');
      }
      return '';
    }, onChunk);
  }

  // OpenAI, OpenRouter, and Custom OpenAI-Compatible endpoints
  const baseUrl = (config.baseUrl || PROVIDER_DEFAULTS[provider].defaultBaseUrl).replace(/\/$/, '');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.apiKey.trim()) {
    headers.Authorization = `Bearer ${config.apiKey.trim()}`;
  }
  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'TGA Personality Atlas';
  }

  const resp = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    signal,
    headers,
    body: JSON.stringify({
      model: config.model || PROVIDER_DEFAULTS[provider].defaultModel,
      stream: true,
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!resp.ok) {
    throw new Error(`${PROVIDER_DEFAULTS[provider].label} error (${resp.status}): ${await safeReadError(resp)}`);
  }

  return await readSseStream(resp, (data) => {
    const choice = data?.choices?.[0];
    return String(choice?.delta?.content ?? '');
  }, onChunk);
}

/**
 * Performs a lightweight 1-token / short connection test for the chosen BYOK configuration.
 */
export async function testProviderConnection(config: ProviderConfig): Promise<string> {
  let received = '';
  await streamReflection({
    config,
    systemInstruction: 'Reply with only the single word READY.',
    userPrompt: 'Ping',
    onChunk: (d) => {
      received += d;
    },
  });
  return received.trim() || 'Connected';
}

async function safeReadError(resp: Response): Promise<string> {
  try {
    const text = await resp.text();
    return text.slice(0, 260);
  } catch {
    return resp.statusText;
  }
}

async function readSseStream(
  resp: Response,
  extractDelta: (json: any) => string,
  onChunk: (delta: string) => void
): Promise<string> {
  const reader = resp.body?.getReader();
  if (!reader) throw new Error('Readable stream unavailable in this browser.');

  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const parsed = JSON.parse(payload);
        const delta = extractDelta(parsed);
        if (delta) {
          fullText += delta;
          onChunk(delta);
        }
      } catch {
        // Ignore partial JSON lines
      }
    }
  }
  return fullText;
}
