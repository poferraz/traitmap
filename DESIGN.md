---
name: "TGA Persona Atlas"
description: "A warm editorial scientific web app design system on sunlit paper (#FAF9F5) with deep ink typography, crisp 1px hairlines, exclusive cobalt-blue pill CTAs, and a strictly separated three-axis data visualization palette."
---

## Overview

TGA Persona Atlas is a warm, editorial-grade scientific web application designed for exploring persona profiles, psychometric trait axes, and relational coupling graphs. Built mobile-first for a `375px` viewport, it pairs the calm clarity of archival sunlit paper (`#FAF9F5`) and crisp white specimen cards (`#FFFFFF`) with authoritative deep-ink typography (`#18222F`).

The visual language balances **editorial minimalism** with **scientific precision**: generous breathing room, `1px` warm-stone hairlines (`#DDDAD2`), and `16px` card radii create a tactile, publication-like surface hierarchy. Interactive calls to action are disciplined—vibrant blue (`#254EDB`) is reserved exclusively for primary pill CTAs, keeping navigation and reading calm while ensuring the three-axis data visualization palette (Cobalt, Teal, Warm Ochre) and graph edge semantics (solid slate-blue vs. dashed vermilion) remain visually unambiguous.

## Colors

The color architecture enforces a strict boundary between **UI chrome / actions** and **data visualization**.

- **Sunlit Paper (`surface: #FAF9F5`) & Crisp Cards (`surface-card: #FFFFFF`):** Establish a warm, low-glare reading canvas with subtle tonal separation between page ground and specimen cards.
- **Deep Ink (`on-surface: #18222F`) & Muted Ink (`on-surface-muted: #555F6E`):** Provide high-contrast editorial legibility for headings, body copy, and scientific annotations, paired with `1px` `#DDDAD2` hairlines.
- **Primary CTA Exclusive (`primary: #254EDB`):** Reserved strictly for primary pill CTA buttons and never used in charts, badges, or decorative accents.
- **Data Visualization Axes (Strictly Separate):**
  - **Stability (`viz-stability: #1D5B9B`):** Cobalt blue for structural consistency metrics and positive axis anchors.
  - **Plasticity (`viz-plasticity: #0F8B8D`):** Deep teal for adaptability and dynamic state transitions.
  - **Disinhibition (`viz-disinhibition: #C86D14`):** Warm ochre for exploratory variance and threshold spikes.
- **Graph Edges:**
  - **Concordant Edge (`viz-edge-slate: #3B5B78`):** Solid `1.5px–2px` slate-blue lines for reinforcing or stable couplings.
  - **Antagonistic Edge (`viz-edge-vermilion: #C93B2B`):** Dashed `1.5px–2px` vermilion lines (`stroke-dasharray="5 4"`) for inhibitory or tension couplings.

```yaml
colors:
  sunlit-paper: "#FAF9F5"
  surface-card: "#FFFFFF"
  deep-ink: "#18222F"
  hairline: "#DDDAD2"
  cta-primary: "#254EDB"
  viz-stability: "#1D5B9B"
  viz-plasticity: "#0F8B8D"
  viz-disinhibition: "#C86D14"
  viz-edge-slate: "#3B5B78"
  viz-edge-vermilion: "#C93B2B"
  light:
    primary: "#254EDB"
    on-primary: "#FFFFFF"
    primary-container: "#DDE1FF"
    on-primary-container: "#001355"
    surface: "#FAF9F5"
    surface-variant: "#F2F0E9"
    on-surface: "#18222F"
    on-surface-variant: "#555F6E"
    outline: "#DDDAD2"
    outline-variant: "#E9E6DF"
    stability-container: "#EBF1FF"
    on-stability-container: "#00315D"
    plasticity-container: "#E6F6F6"
    on-plasticity-container: "#003738"
    disinhibition-container: "#FFEDE3"
    on-disinhibition-container: "#4E2600"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
```

## Typography

A dual-family editorial pairing anchors the typographic voice: **Funnel Display** lends geometric character and crisp aperture poise to display titles and card headings, while **Funnel Sans** delivers effortless legibility across dense scientific descriptions, axis labels, and mobile UI controls. **Spline Sans Mono** is reserved for tabular metrics, persona IDs, and graph coordinates.

```yaml
typography:
  display-lg:
    fontFamily: "Funnel Display"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 40px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Funnel Display"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Funnel Display"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Funnel Display"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Funnel Display"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Funnel Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Funnel Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Funnel Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Funnel Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Funnel Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

The system is **mobile-first (`375px` baseline)** with a single-column editorial flow and generous vertical rhythm. Page margins stay at `20px` on `375px` viewports, expanding to `24px`–`32px` on tablet and a centered `760px`–`960px` reading column on desktop. A strict `4px` base unit (`8px`, `12px`, `16px`, `20px`, `24px`, `32px`) governs all internal card padding and inter-section whitespace, keeping component internals distinct from page-level breathing room.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

Hierarchy relies on **tonal surface contrast and `1px` structural hairlines** rather than heavy drop shadows. White cards (`#FFFFFF`) sit cleanly atop the sunlit paper canvas (`#FAF9F5`) bounded by `1px` `#DDDAD2` borders. Interactive or elevated overlays (such as floating action sheets or tooltips) may use a whisper-soft warm ink shadow (`0 4px 16px rgba(24, 34, 47, 0.06)`) paired with a `1px` `#DDDAD2` border.

## Shapes

The shape language pairs **generous architectural card rounding (`16px`)** with **full-pill interactive controls (`9999px`)** for primary CTAs, filter chips, and axis legend pills. Form inputs and compact data containers use `12px` radii, while small status tags or graph legend swatches use `4px`–`8px`.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, purposeful, and restrained—like turning the page of an archival field guide. Interactive state transitions (pill button presses, filter toggles, and card focus states) resolve in `120ms`, while panel or drawer entrances decelerate smoothly over `240ms`. Data visualization transitions (axis bars and graph edge highlights) use `200ms` symmetric easing and always honor `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  viz-transition:
    duration: 200ms
    delay: 0ms
    timingFunction: ease-in-out
```

## Voice & Content Strategy

- **Tone of voice:** Clear, empirical, and warm-editorial—precise without sounding cold or clinical. Explain psychometric patterns plainly rather than burying them in jargon.
- **Capitalisation:** Sentence case for headings, card titles, button labels, and axis descriptions; uppercase (`letterSpacing: 0.4px`) only for small `label-sm` scientific eyebrows and category tags.
- **Terminology:** Consistently use **Stability**, **Plasticity**, and **Disinhibition** for the three primary persona axes, and **Concordant** (solid slate-blue) vs. **Antagonistic** (dashed vermilion) for graph edges.
- **Button labels:** Concise verb-object phrases in pill CTAs (e.g., "Explore atlas", "Compare personas", "Reset filters"), never generic "OK" or "Submit".
- **Numbers & units:** Use tabular figures (`Spline Sans Mono`) for scores, indices, and edge weights (e.g., `0.84`, `+12%`, `n = 42`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`


## Product Extensions (Locked Decisions)

- **Default Visualization (Mobile & Desktop):** Interactive 3D Tower (`Tower3D`) is the default on both `375px` mobile and `1440px` desktop, paired with a clean `3D | 2D` toggle (`NetworkMap2D` SVG atlas as toggle and automatic WebGL fallback) plus camera-fly tier focus presets (`All Tiers | 3 Forces | 6 Traits | 28 Facets`).
- **Label Hierarchy:** Lead everywhere with warm, gentle, non-judgmental consumer labels and pair each construct with its exact Vanderbilt published term as an uppercase pill badge (`TGA · Stability`, `TGA · Neuroticism`, `TGA · Disinhibition`, etc.).
- **Colorblind-Safe Data Palette:** Keep `#254EDB` strictly for primary CTAs and active tab indicators. Encode graph edges via dual channels: **Concordant (`+r`)** = solid `#3B5B78` slate-blue; **Antagonistic (`−r`)** = dashed `#C93B2B` vermilion (`stroke-dasharray="5 4"`). Trait categoricals use Okabe-Ito-grounded distinct hues (`#C95B3C`, `#0F8B8D`, `#1D5B9B`, `#4A7C59`, `#7A5195`, `#C86D14`).
