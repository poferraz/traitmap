# Taxonomic Graph Analysis (TGA) Findings & Reference Inventory

**Primary Study:** Samo, A., Garrido, L. E., Abad, F. J., Golino, H., McAbee, S. T., & Christensen, A. P. (2025). *"Revisiting the IPIP-NEO Personality Hierarchy with Taxonomic Graph Analysis."* *European Journal of Personality*. DOI: `10.1177/08902070251352590` | Preprint: `https://osf.io/zx7tc/` (CC-BY 4.0)
**OSF Data & Analysis Repository:** `https://osf.io/hwpa9/` (CC-BY 4.0 International)
**Underlying Item Bank:** Public-domain IPIP-NEO-300 (`https://osf.io/tbmh5/`, $N = 149,337$).

## Verified Hierarchical Structure

- **Final Items:** **221** items (retained from 300 after Unique Variable Analysis removed local-dependence/redundant items and 7 iterative robustness runs).
- **Level 1 — 28 Narrow Facets:**
  1. Anxiety (18 items)
  2. Gregariousness (22 items)
  3. Trust (3 items)
  4. Self-efficacy (7 items)
  5. Anger (9 items)
  6. Fairness (5 items)
  7. Orderliness (11 items)
  8. Dominance (14 items)
  9. Emotionality (7 items)
  10. Adventurousness (9 items)
  11. Determination (4 items)
  12. Excitement-seeking (5 items)
  13. Intellect (10 items)
  14. Attention-seeking (7 items)
  15. Cheerfulness (9 items)
  16. Liberalism (9 items)
  17. Artistic Interests (7 items)
  18. Empathy (14 items)
  19. Work Ethic (5 items)
  20. Cautiousness (10 items)
  21. Manipulativeness (6 items)
  22. Humility (3 items)
  23. Introspection (6 items)
  24. Honesty (3 items)
  25. Immoderation (6 items)
  26. Self-discipline (4 items)
  27. Recklessness (5 items)
  28. Calmness (3 items)
- **Level 2 — 6 Traits:**
  1. **Neuroticism** ← Anxiety, Anger, Dominance, Emotionality
  2. **Sociability** ← Gregariousness, Trust, Attention-seeking, Cheerfulness, Empathy, Humility
  3. **Conscientiousness** ← Self-efficacy, Orderliness, Determination, Work Ethic, Self-discipline, Calmness
  4. **Integrity** ← Fairness, Manipulativeness, Honesty
  5. **Openness to Experience** ← Adventurousness, Intellect, Liberalism, Artistic Interests, Introspection
  6. **Impulsivity** ← Excitement-seeking, Cautiousness, Immoderation, Recklessness
- **Level 3 — 3 Meta-Traits:**
  1. **Stability** ← Neuroticism (-), Conscientiousness (+)
  2. **Plasticity** ← Sociability (+), Openness to Experience (+)
  3. **Disinhibition** ← Integrity (-), Impulsivity (+)

## Verified OSF Assets (`osf.io/hwpa9/analysis/`)

| File | URL | Contents |
| --- | --- | --- |
| `tga_ipip_key.csv` | `https://osf.io/download/ey5uq/` | 221 item definitions, reverse keys, Level 1/2/3 community assignments, and polarity-aligned loadings |
| `full_tga_ipip_results.RData` | `https://osf.io/download/tfxbr/` | `ega_first_level` (221×221), `ega_second_level` (28×28), `ega_third_level` (6×6) networks & memberships |
| `data/level-1_loadings.csv` | `https://osf.io/download/kauvg/` | Standardized Level-1 network loadings (221 × 28) |
| `data/level-2_loadings.csv` | `https://osf.io/download/tmq42/` | Standardized Level-2 network loadings (28 × 6) |
| `data/level-3_loadings.csv` | `https://osf.io/download/67ded40f9a858851c6c6fd49/` | Standardized Level-3 network loadings (6 × 3) |
| `data/level-1_ipip_items_final.csv` | `https://osf.io/download/sp9ue/` | $N = 149,337$ cleaned item matrix (221 cols, empirical direction applied) |
| `data/level-1_scores.csv` | `https://osf.io/download/54pkw/` | $N = 149,337$ pre-alignment Level-1 scores (28 cols) |
| `data/level-2_scores.csv` | `https://osf.io/download/jh5p2/` | $N = 149,337$ pre-alignment Level-2 scores (6 cols) |
| `data/level-3_scores.csv` | `https://osf.io/download/bqc9u/` | $N = 149,337$ pre-alignment Level-3 scores (3 cols) |

## Scoring Math & Sign Alignment

1. **Scoring Formula (`EGAnet::net.scores` simple structure):**
   $$\text{Scores} = \text{scale}(\mathbf{X}) \cdot \mathbf{W}_{\text{simple}}$$
   where `scale(X)` centers each column by its population mean and divides by its sample SD (`ddof = 1`), and `W_simple` zeroes out cross-loadings outside each node's assigned community.
   - Level 1 takes raw `1..5` item responses directly (note: `tga_ipip_key.csv`'s aligned `first_loadings` already encode negative polarity on all `reverse == TRUE` items, verified across all 221 items) → standardized via population item means/SDs → weighted by simple Level-1 loadings → 28 raw facet scores.
   - Level 2 takes the 28 facet scores → standardized via population Level-1 means/SDs → weighted by simple Level-2 loadings → 6 raw trait scores.
   - Level 3 takes the 6 trait scores → standardized via population Level-2 means/SDs → weighted by simple Level-3 loadings → 3 raw meta-trait scores.
2. **Short-Form Validation (84 items = Top 3 by `|first_loadings|` per facet, $N = 149,337$):**
   - Facet correlations vs. 221-item full form: $r \in [0.879, 1.000]$, mean $r = 0.950$.
   - Trait correlations: `[0.964, 0.956, 0.991, 0.985, 0.966, 0.984]`.
   - Meta-trait correlations: `[0.982, 0.968, 0.990]`.
2. **Sign Alignment (`22_Align_Levels.R`):**
   - Raw `EGAnet` communities have arbitrary overall sign per factor. `tga_ipip_key.csv` documents the canonical polarity-aligned loadings so higher scores correspond to higher standing on the named construct (`Anxiety`, `Anger`, `Fairness`, `Dominance`, etc.).
   - When flipping a node's sign at level $k$, its loading column at level $k$, its row & column in the level $k+1$ network matrix, and its loading row at level $k+1$ are all negated consistently.
3. **Ethical & Non-Clinical Boundary:**
   - Designed strictly for educational self-exploration against a general-population reference ($N = 149,337$). Not a clinical, diagnostic, or psychopathology instrument.
