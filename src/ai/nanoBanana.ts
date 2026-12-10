import { GoogleGenAI } from '@google/genai';
import type { ProfileResult, TgaModel } from '../types/tga';

export interface UpscaleResult {
  pngDataUrl: string;
}

export interface LayeredSvgResult {
  svgText: string;
  svgDataUrl: string;
  previewPngDataUrl: string | null;
}

export interface EmblemResult {
  pngDataUrl: string;
}

function createNanoBananaClient(apiKey: string): GoogleGenAI {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    throw new Error('Nano Banana 3 requires a paid-tier Google Gemini API key in BYOK Settings.');
  }
  return new GoogleGenAI({
    apiKey: trimmed,
    httpOptions: {
      apiVersion: 'v1beta',
      timeout: 300_000,
    },
  });
}

function stripDataUrlPrefix(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(',');
  return commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
}

function decodeBase64ToUtf8(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Capability 1: 4K Print Upscale of the live 3D Three.js WebGL screenshot.
 * Follows Nano Banana 3 upscale contract: image-only input, no text prompt, omit aspect_ratio.
 */
export async function upscaleTowerSnapshot(apiKey: string, pngDataUrl: string): Promise<UpscaleResult> {
  const ai = createNanoBananaClient(apiKey);
  const base64 = stripDataUrlPrefix(pngDataUrl);

  const response = await ai.interactions.create({
    model: 'gemini-nano-banana-3',
    input: [{ type: 'image', mime_type: 'image/png', data: base64 }],
    response_modalities: ['image'],
    generation_config: {
      image_config: { task: 'upscale' },
    },
    response_format: {
      type: 'image',
      image_size: '4K',
      mime_type: 'image/png',
    },
    store: false,
  });

  const outData = response.output_image?.data;
  if (!outData) {
    throw new Error('Nano Banana 3 did not return an upscaled PNG image.');
  }
  return {
    pngDataUrl: `data:image/png;base64,${outData}`,
  };
}

/**
 * Capability 2: Editable Layered SVG (`svg_layering`) summarizing the user's 3-tier personality map.
 * Extracts both editable `image/svg+xml` and flattened PNG preview from `interaction.steps`.
 */
export async function generateLayeredProfilePoster(
  apiKey: string,
  profile: ProfileResult,
  model: TgaModel
): Promise<LayeredSvgResult> {
  const ai = createNanoBananaClient(apiKey);

  const topFacets = Object.values(profile.facets)
    .sort((a, b) => b.percentile - a.percentile)
    .slice(0, 4)
    .map((f) => `${f.name} (${Math.round(f.percentile)}th)`)
    .join(', ');

  const metaSummary = model.metaTraits
    .map((m) => `${m.name}: ${Math.round(profile.metaTraits[m.id]?.percentile ?? 50)}%`)
    .join(' · ');

  const prompt = `Clean Swiss-scientific editorial poster on sunlit warm off-white paper (#faf9f5) titled 'TGA PERSONALITY ATLAS'.
Show three stacked translucent pool-blue glass geometric planes connected by fine dashed vertical lines, representing Stability, Plasticity, and Disinhibition (${metaSummary}).
Include crisp legible typography highlighting top facets: ${topFacets}.
Minimalist daylight optical studio aesthetic, deep pool-blue ink (#182b40), subtle emerald (#1b8a5a) and coral (#d9534f) network arcs.`;

  const response = await ai.interactions.create({
    model: 'gemini-nano-banana-3',
    input: prompt,
    response_modalities: ['text', 'image'],
    generation_config: {
      image_config: { task: 'svg_layering' },
      thinking_level: 'medium',
    },
    response_format: {
      type: 'image',
      aspect_ratio: '3:4',
      image_size: '2K',
    },
    store: false,
  });

  let svgB64: string | null = null;
  let pngB64: string | null = null;

  for (const step of response.steps ?? []) {
    if (step.type !== 'model_output') continue;
    for (const item of step.content ?? []) {
      if (item.type === 'image' && item.data) {
        if (String(item.mime_type ?? '').includes('svg')) {
          svgB64 = item.data;
        } else {
          pngB64 = item.data;
        }
      }
    }
  }

  if (!svgB64) {
    throw new Error('Nano Banana 3 did not return a layered SVG asset.');
  }

  const svgText = decodeBase64ToUtf8(svgB64);
  return {
    svgText,
    svgDataUrl: `data:image/svg+xml;base64,${svgB64}`,
    previewPngDataUrl: pngB64 ? `data:image/png;base64,${pngB64}` : null,
  };
}

/**
 * Capability 3: Transparent RGBA PNG Editorial Emblem (`background: "transparent"`).
 */
export async function generateTransparentEmblem(
  apiKey: string,
  profile: ProfileResult,
  model: TgaModel
): Promise<EmblemResult> {
  const ai = createNanoBananaClient(apiKey);

  const topMeta = Object.values(profile.metaTraits).sort((a, b) => b.percentile - a.percentile)[0];
  const topFacets = Object.values(profile.facets)
    .sort((a, b) => b.percentile - a.percentile)
    .slice(0, 3)
    .map((f) => f.name)
    .join(', ');

  const metaDesc = model.metaTraits.find((m) => m.id === topMeta?.id)?.name ?? 'Stability';

  const prompt = `A sculptural translucent optical glass prism emblem inspired by ${metaDesc} and the personality facets ${topFacets}.
Three hovering clear aqua-tinted glass discs stacked vertically and linked by fine crystalline filaments, crisp sunlit specular edges, isolated with clean sharp edges and no drop shadow or background.`;

  const response = await ai.interactions.create({
    model: 'gemini-nano-banana-3',
    input: prompt,
    response_modalities: ['text', 'image'],
    generation_config: {
      thinking_level: 'medium',
    },
    response_format: {
      type: 'image',
      background: 'transparent',
      mime_type: 'image/png',
      aspect_ratio: '1:1',
      image_size: '2K',
    },
    store: false,
  });

  const outData = response.output_image?.data;
  if (!outData) {
    throw new Error('Nano Banana 3 did not return a transparent emblem image.');
  }
  return {
    pngDataUrl: `data:image/png;base64,${outData}`,
  };
}
