/**
 * Resolves CSS custom properties (including OKLCH tokens from tokens.css)
 * into sRGB hex strings for Three.js WebGL materials and 2D Canvas exports.
 */

export interface ResolvedPalette {
  paper: string;
  paper2: string;
  ink: string;
  ink2: string;
  muted: string;
  rule: string;
  accent: string;
  shade: string;
  edgePos: string;
  edgeNeg: string;
  synergy: string;
  tension: string;
  traits: Record<string, string>;
  metaTraits: Record<string, string>;
}

const FALLBACK_PALETTE: ResolvedPalette = {
  paper: '#faf9f5',
  paper2: '#f3f1ec',
  ink: '#1e2c3a',
  ink2: '#394b5d',
  muted: '#617180',
  rule: '#dce1e5',
  accent: '#1a6b96',
  shade: '#b9dce8',
  edgePos: '#1e8a5c',
  edgeNeg: '#cf483b',
  synergy: '#18885a',
  tension: '#d06725',
  traits: {
    t_1: '#cf4c3a',
    t_2: '#1d8594',
    t_3: '#25679b',
    t_4: '#23825c',
    t_5: '#b8761f',
    t_6: '#9e4582',
  },
  metaTraits: {
    m_1: '#236496',
    m_2: '#1a857e',
    m_3: '#cf5338',
  },
};

function resolveCssColorToHex(varName: string, fallback: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return fallback;
  }
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    if (!raw) return fallback;
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return fallback;
    ctx.fillStyle = raw;
    ctx.fillRect(0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;
    const hex =
      '#' +
      [data[0], data[1], data[2]]
        .map((c) => c.toString(16).padStart(2, '0'))
        .join('');
    return hex;
  } catch {
    return fallback;
  }
}

export function getResolvedPalette(): ResolvedPalette {
  return {
    paper: resolveCssColorToHex('--color-paper', FALLBACK_PALETTE.paper),
    paper2: resolveCssColorToHex('--color-paper-2', FALLBACK_PALETTE.paper2),
    ink: resolveCssColorToHex('--color-ink', FALLBACK_PALETTE.ink),
    ink2: resolveCssColorToHex('--color-ink-2', FALLBACK_PALETTE.ink2),
    muted: resolveCssColorToHex('--color-muted', FALLBACK_PALETTE.muted),
    rule: resolveCssColorToHex('--color-rule', FALLBACK_PALETTE.rule),
    accent: resolveCssColorToHex('--color-accent', FALLBACK_PALETTE.accent),
    shade: resolveCssColorToHex('--color-shade', FALLBACK_PALETTE.shade),
    edgePos: resolveCssColorToHex('--color-edge-pos', FALLBACK_PALETTE.edgePos),
    edgeNeg: resolveCssColorToHex('--color-edge-neg', FALLBACK_PALETTE.edgeNeg),
    synergy: resolveCssColorToHex('--color-synergy', FALLBACK_PALETTE.synergy),
    tension: resolveCssColorToHex('--color-tension', FALLBACK_PALETTE.tension),
    traits: {
      t_1: resolveCssColorToHex('--color-trait-1', FALLBACK_PALETTE.traits.t_1),
      t_2: resolveCssColorToHex('--color-trait-2', FALLBACK_PALETTE.traits.t_2),
      t_3: resolveCssColorToHex('--color-trait-3', FALLBACK_PALETTE.traits.t_3),
      t_4: resolveCssColorToHex('--color-trait-4', FALLBACK_PALETTE.traits.t_4),
      t_5: resolveCssColorToHex('--color-trait-5', FALLBACK_PALETTE.traits.t_5),
      t_6: resolveCssColorToHex('--color-trait-6', FALLBACK_PALETTE.traits.t_6),
    },
    metaTraits: {
      m_1: resolveCssColorToHex('--color-meta-1', FALLBACK_PALETTE.metaTraits.m_1),
      m_2: resolveCssColorToHex('--color-meta-2', FALLBACK_PALETTE.metaTraits.m_2),
      m_3: resolveCssColorToHex('--color-meta-3', FALLBACK_PALETTE.metaTraits.m_3),
    },
  };
}
