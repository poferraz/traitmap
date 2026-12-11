/**
 * Resolves CSS custom properties from tokens.css into sRGB hex strings
 * for Three.js WebGL materials and SVG/PNG exports.
 */

export interface ResolvedPalette {
  paper: string;
  card: string;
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
  metaSoft: Record<string, string>;
  metaInk: Record<string, string>;
}

const FALLBACK_PALETTE: ResolvedPalette = {
  paper: '#FAF9F5',
  card: '#FFFFFF',
  paper2: '#F2F0E9',
  ink: '#18222F',
  ink2: '#3A4656',
  muted: '#555F6E',
  rule: '#DDDAD2',
  accent: '#254EDB',
  shade: '#EBF1FF',
  edgePos: '#3B5B78',
  edgeNeg: '#C93B2B',
  synergy: '#3B5B78',
  tension: '#C93B2B',
  traits: {
    t_1: '#C95B3C',
    t_2: '#0F8B8D',
    t_3: '#1D5B9B',
    t_4: '#4A7C59',
    t_5: '#7A5195',
    t_6: '#C86D14',
  },
  metaTraits: {
    m_1: '#1D5B9B',
    m_2: '#0F8B8D',
    m_3: '#C86D14',
  },
  metaSoft: {
    m_1: '#EBF1FF',
    m_2: '#E6F6F6',
    m_3: '#FFEDE3',
  },
  metaInk: {
    m_1: '#00315D',
    m_2: '#003738',
    m_3: '#4E2600',
  },
};

function resolveCssColorToHex(varName: string, fallback: string): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return fallback;
  }
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    if (!raw) return fallback;
    if (/^#[0-9a-f]{6}$/i.test(raw)) return raw.toUpperCase();
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');
    if (!ctx) return fallback;
    ctx.fillStyle = raw;
    ctx.fillRect(0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;
    return (
      '#' +
      [data[0], data[1], data[2]]
        .map((c) => c.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  } catch {
    return fallback;
  }
}

export function getResolvedPalette(): ResolvedPalette {
  return {
    paper: resolveCssColorToHex('--color-paper', FALLBACK_PALETTE.paper),
    card: resolveCssColorToHex('--color-card', FALLBACK_PALETTE.card),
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
    metaSoft: {
      m_1: resolveCssColorToHex('--color-meta-1-soft', FALLBACK_PALETTE.metaSoft.m_1),
      m_2: resolveCssColorToHex('--color-meta-2-soft', FALLBACK_PALETTE.metaSoft.m_2),
      m_3: resolveCssColorToHex('--color-meta-3-soft', FALLBACK_PALETTE.metaSoft.m_3),
    },
    metaInk: {
      m_1: resolveCssColorToHex('--color-meta-1-ink', FALLBACK_PALETTE.metaInk.m_1),
      m_2: resolveCssColorToHex('--color-meta-2-ink', FALLBACK_PALETTE.metaInk.m_2),
      m_3: resolveCssColorToHex('--color-meta-3-ink', FALLBACK_PALETTE.metaInk.m_3),
    },
  };
}
