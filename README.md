<div align="center">

# TraitMap

**Your personality isn't a 4-letter box. It's a 3D network.**

An open-source, 100% local-first personality atlas built on Vanderbilt University's 2025 **Taxonomic Graph Analysis (TGA)** (`N = 149,337`) — mapping **28 facets → 6 broad traits → 3 core forces** as an interactive 3-tier 3D glass tower.

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-254EDB?style=flat-square)](https://poferraz.github.io/traitmap/)
[![License: MIT](https://img.shields.io/badge/Code-MIT-18222F?style=flat-square)](./LICENSE)
[![Data: CC-BY 4.0](https://img.shields.io/badge/TGA_Data-CC--BY_4.0-0F8B8D?style=flat-square)](https://osf.io/hwpa9/)
[![Zero Tracking](https://img.shields.io/badge/Privacy-100%25_Local_Browser-4A7C59?style=flat-square)](#100-local-first-privacy)

<br />

<img src="./docs/desktop-3d-tower.png" alt="TraitMap 3D Personality Network Workspace on Desktop" width="100%" />

</div>

---

## Why TraitMap?

Most personality tests either cram you into **16 rigid archetypes** or flatten your answers into **5 isolated bar charts** that hide *why* your traits pull together or collide.

In 2025, researchers at Vanderbilt University and collaborators (**Samo, Garrido, Abad, Golino, McAbee, & Christensen, 2025**) applied bottom-up **Taxonomic Graph Analysis (TGA)** to `N = 149,337` IPIP-NEO respondents and uncovered a sharper, empirically grounded 3-level structure — including **three newly separated traits** (*Sociability, Integrity, Impulsivity*) and a third apex dimension missed by classic Big Five models: **Disinhibition**.

**TraitMap** is the first open, mobile-first interactive 3D network app built directly on the published `EGAnet` loadings and `N = 149,337` norm tables.

| | Legacy Personality Apps | **TraitMap (2025 TGA)** |
| --- | --- | --- |
| **Structure** | 4-letter boxes or 5 flat bars | **3-tier living network** (`28` facets → `6` traits → `3` core forces) |
| **Hidden Nuance** | Blurs Extraversion, Agreeableness & Impulse control | Separates **Social Warmth** (*Sociability*), **Principles** (*Integrity*) & **Spontaneity** (*Impulsivity*) |
| **Cross-Trait Tensions** | Generic horoscope-style text | **Empirical partial-correlation edges** showing real synergies & internal tensions |
| **Scoring Engine** | Opaque proprietary black box | **Deterministic `EGAnet::net.scores`** verified against golden vectors |
| **Privacy** | Account wall & cloud profiling | **Zero backend, zero tracking** — 100% client-side in your browser |

---

## Mobile-First Experience (`375px` → `1440px`)

Designed mobile-first with [Google Stitch Design DNA](./DESIGN.md): sunlit archival paper (`#FAF9F5`), single-statement thumb-friendly Likert cards (`52px` targets), camera-fly tier focus (`3 Forces` / `6 Traits` / `28 Facets`), and instant PNG, SVG, and clipboard summary exports.

<table>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/mobile-landing.png" alt="TraitMap Mobile Landing" width="240" /><br />
      <sub><strong>1. Interactive Teaser</strong><br />Expand 3 forces → 6 traits</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/mobile-3d-map.png" alt="TraitMap Mobile 3D Tower" width="240" /><br />
      <sub><strong>2. Default 3D Tower</strong><br />Camera-fly tier focus + 2D toggle</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/mobile-summary.png" alt="TraitMap Mobile Results & Export" width="240" /><br />
      <sub><strong>3. Tensions & Export</strong><br />PNG, SVG, &amp; copyable summary</sub>
    </td>
  </tr>
</table>

---

## Key Features

- **Rotatable 3D Glass Tower (Default on Mobile & Desktop):** Inspect all 3 levels stacked in 3D with Three.js / React Three Fiber, smooth camera-fly tier presets (`All Tiers`, `3 Forces`, `6 Traits`, `28 Facets`), enlarged touch hitboxes on mobile, plus an instant **`3D Tower | 2D Atlas`** toggle and automatic WebGL fallback.
- **Quick Map (84 items, ~7 min) → Full Precision (221 items, ~18 min):** The validated 84-item quick form achieves a mean facet correlation of **`r = 0.950`** with the full 221-item TGA instrument — and your answers carry straight into the full battery without repeating a single question.
- **Gentle Consumer Labels + `TGA` Academic Badges:** Every construct leads with plain-English, non-judgmental naming (e.g., *Emotional Sensitivity*, *Unfiltered Drive*, *Strategic Persuasion*) paired with its exact published Vanderbilt badge (`TGA · Neuroticism`, `TGA · Disinhibition`, `TGA · Manipulativeness`).
- **Colorblind-Safe Dual Edge Encoding:** Positive population links (**Concordant `+r`**) render as solid slate-blue lines (`#3B5B78`); negative links (**Antagonistic `−r`**) render as dashed vermilion lines (`#C93B2B`).
- **Standout Tensions & Synergies:** Automatically surfaces where your personal facet scores align with population clusters vs. where two normally correlated traits pull apart.
- **100% Local-First Privacy & Export:** Everything scores locally in `localStorage`. Export **high-DPI PNG**, **vector SVG**, **copyable plain-text summary**, or **raw JSON** anytime — plus optional **BYOK Gemini reflection** (never alters deterministic scores).

---

## The 3-Level TGA Personality Hierarchy

| Level 3 · Core Force (`TGA`) | Level 2 · Broad Traits (`TGA`) | Level 1 · 28 Narrow Facets (`TGA`) |
| --- | --- | --- |
| **Inner Grounding**<br />`TGA · Stability` | **Emotional Sensitivity** (`Neuroticism` −)<br />**Structured Follow-Through** (`Conscientiousness` +) | Alert Vigilance (`Anxiety`), Quick Friction (`Anger`), Assertive Presence (`Dominance`), Emotional Depth (`Emotionality`) · Grounded Capability (`Self-efficacy`), Order & Structure (`Orderliness`), Goal Persistence (`Determination`), Diligent Craft (`Work Ethic`), Steady Follow-Through (`Self-discipline`), Even-Keeled Composure (`Calmness`) |
| **Expansive Energy**<br />`TGA · Plasticity` | **Social Warmth** (`Sociability` +)<br />**Curiosity & Exploration** (`Openness` +) | Social Gathering (`Gregariousness`), Open Trust (`Trust`), Expressive Visibility (`Attention-seeking`), Upbeat Warmth (`Cheerfulness`), Empathic Attunement (`Empathy`), Quiet Modesty (`Humility`) · Novelty Seeking (`Adventurousness`), Conceptual Curiosity (`Intellect`), Conventional Questioning (`Liberalism`), Aesthetic Appreciation (`Artistic Interests`), Reflective Inwardness (`Introspection`) |
| **Unfiltered Drive**<br />`TGA · Disinhibition` | **Principled Steadiness** (`Integrity` −)<br />**Spontaneity & Pace** (`Impulsivity` +) | Fair Play (`Fairness`), Strategic Persuasion (`Manipulativeness`), Candid Directness (`Honesty`) · High-Stimulation Drive (`Excitement-seeking`), Deliberate Foresight (`Cautiousness`), Appetite & Craving (`Immoderation`), Bold Risk-Taking (`Recklessness`) |

---

## Quick Start

```bash
git clone https://github.com/poferraz/traitmap.git
cd traitmap
npm install
npm run dev
```

Run deterministic scoring & insight tests and build for production:

```bash
npm test
npm run build
```

---

## Architecture & Research

- [`src/engine/scoring.ts`](./src/engine/scoring.ts) — Deterministic `EGAnet::net.scores` matrix pipeline (`scale(X) · W_simple`) verified against [`golden-vectors.json`](./src/data/golden-vectors.json)
- [`src/engine/insights.ts`](./src/engine/insights.ts) — Percentile-anchored standing copy, tension formatting, & shareable summary builder
- [`src/components/Tower3D.tsx`](./src/components/Tower3D.tsx) & [`src/components/NetworkMap2D.tsx`](./src/components/NetworkMap2D.tsx) — Three.js 3-tier tower + crisp 2D SVG atlas
- [`DESIGN.md`](./DESIGN.md) — Google Stitch Design DNA specification
- [`research/tga-findings.md`](./research/tga-findings.md) & [`research/personality-apps-deep-research.md`](./research/personality-apps-deep-research.md) — Psychometric reference audit & market gap research
- [`scripts/build_tga_bundle.py`](./scripts/build_tga_bundle.py) — Reproducible pipeline building [`tga-model.json`](./src/data/tga-model.json) from OSF artifacts

---

## Scientific Attribution & Non-Clinical Notice

- **Primary Study:** Samo, A., Garrido, L. E., Abad, F. J., Golino, H., McAbee, S. T., & Christensen, A. P. (2025). *"Revisiting the IPIP-NEO Personality Hierarchy with Taxonomic Graph Analysis."* *European Journal of Personality*. DOI: [`10.1177/08902070251352590`](https://doi.org/10.1177/08902070251352590) · Preprint: [`osf.io/zx7tc`](https://osf.io/zx7tc/) · Data/Scripts: [`osf.io/hwpa9`](https://osf.io/hwpa9/) (CC-BY 4.0)
- **Item Bank & Norm Sample:** Public-domain **IPIP-NEO-300** (`N = 149,337`, [`osf.io/tbmh5`](https://osf.io/tbmh5/))

> **Non-Clinical Notice:** TraitMap is an educational self-reflection tool designed for exploring normal-range personality patterns against a general-population baseline. It is **not** a clinical, medical, or psychological diagnostic instrument.
