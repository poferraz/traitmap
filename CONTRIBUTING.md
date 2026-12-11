# Contributing to TraitMap

Thanks for helping make bottom-up network psychometrics open, accessible, and privacy-respecting.

## Development Setup

```bash
npm install
npm run dev
```

Run tests and production typecheck/build before opening a PR:

```bash
npm test
npm run build
```

## Core Principles

1. **Deterministic Psychometrics Only:** All percentile and factor computations live in `src/engine/scoring.ts` and are verified against `src/data/golden-vectors.json`. Never let an LLM compute, adjust, or hallucinate numerical scores.
2. **Non-Clinical, Non-Judgmental Copy:** TraitMap is an educational self-reflection tool, never a medical or diagnostic instrument. Keep labels constructive and anchored to empirical percentiles (`src/data/labels.ts` & `src/engine/insights.ts`).
3. **Colorblind-Safe Data Viz:** Keep `#254EDB` reserved strictly for primary UI CTAs, and preserve dual-encoded graph links (solid `#3B5B78` for concordant `+r` vs. dashed `#C93B2B` for antagonistic `−r`).
4. **Local-First Privacy:** User answers stay strictly in browser `localStorage` with zero analytics, tracking, or server persistence.
