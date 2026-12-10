#!/usr/bin/env python3
"""
Builds the verified Taxonomic Graph Analysis (TGA) JSON model bundle and
golden test vectors directly from Samo et al. (2025) OSF artifacts (osf.io/hwpa9).
"""

from __future__ import annotations

import json
import os
import re
import subprocess
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
import rdata

ROOT = Path(__file__).resolve().parent.parent
CACHE_DIR = ROOT / ".cache" / "osf"
OUT_MODEL = ROOT / "src" / "data" / "tga-model.json"
OUT_GOLDEN = ROOT / "src" / "data" / "golden-vectors.json"

OSF_FILES = {
    "tga_ipip_key.csv": "https://osf.io/download/ey5uq/",
    "full_tga_ipip_results.RData": "https://osf.io/download/tfxbr/",
    "level-1_loadings.csv": "https://osf.io/download/kauvg/",
    "level-2_loadings.csv": "https://osf.io/download/tmq42/",
    "level-3_loadings.csv": "https://osf.io/download/67ded40f9a858851c6c6fd49/",
    "level-1_ipip_items_final.csv": "https://osf.io/download/sp9ue/",
    "level-1_scores.csv": "https://osf.io/download/54pkw/",
    "level-2_scores.csv": "https://osf.io/download/jh5p2/",
    "level-3_scores.csv": "https://osf.io/download/bqc9u/",
}

# Plain-English descriptions and pole labels for all 28 facets, 6 traits, and 3 meta-traits.
FACET_DESCRIPTIONS: dict[int, tuple[str, str, str]] = {
    1: (
        "Tendency to feel tense, worried, self-conscious, or easily overwhelmed by uncertain outcomes.",
        "Vigilant, anticipatory, sensitive to potential pitfalls",
        "Unfazed, relaxed under pressure, seldom rattled",
    ),
    2: (
        "Comfort and energy drawn from social gatherings, friendships, and warm group connection.",
        "Outgoing, energized by crowds, quick to warm up",
        "Reserved, prefers quiet solitude or small circles",
    ),
    3: (
        "Baseline assumption that other people act in good faith and deserve the benefit of the doubt.",
        "Open-hearted, assumes goodwill in others",
        "Guarded, skeptical of hidden motives",
    ),
    4: (
        "Confidence in your capability to handle challenges, solve problems, and execute tasks effectively.",
        "Self-assured, resourceful, expects to succeed",
        "Self-doubting, hesitant about personal capability",
    ),
    5: (
        "Threshold for feeling irritated, frustrated, or quick-tempered when things go wrong.",
        "Quick to flare up, expressive of frustration",
        "Patient, slow to anger, even-tempered",
    ),
    6: (
        "Commitment to playing by the rules, honoring agreements, and avoiding shortcuts at others' expense.",
        "Principled, rule-respecting, scrupulous",
        "Rule-bending, pragmatic around boundaries",
    ),
    7: (
        "Preference for structure, tidiness, advance planning, and consistent routines.",
        "Methodical, structured, likes clear plans",
        "Spontaneous, comfortable with looseness and clutter",
    ),
    8: (
        "Willingness to take charge, speak firmly, push back, and engage in confrontation when needed.",
        "Assertive, direct, comfortable taking command",
        "Accommodating, conflict-averse, yields easily",
    ),
    9: (
        "Depth and intensity with which you notice, feel, and are moved by emotional experiences.",
        "Deeply feeling, emotionally vivid and responsive",
        "Detached, steady, rarely swept by emotion",
    ),
    10: (
        "Appetite for novelty, variety, unfamiliar experiences, and stepping outside established habits.",
        "Variety-seeking, adaptable, eager for new paths",
        "Habit-grounded, prefers familiar routines",
    ),
    11: (
        "Drive to set clear goals, follow through on commitments, and push steadily toward outcomes.",
        "Goal-driven, persistent, follows plans through",
        "Unpressured, less driven by fixed targets",
    ),
    12: (
        "Desire for high-energy stimulation, action, fast pace, and thrilling environments.",
        "Action-oriented, thrives on pace and adrenaline",
        "Calm-seeking, prefers low-key environments",
    ),
    13: (
        "Enjoyment of abstract ideas, complex puzzles, reading, and conceptual problem-solving.",
        "Analytical, curious about ideas and complexity",
        "Concrete, prefers practical matters over theory",
    ),
    14: (
        "Comfort standing out, talking about yourself, and stepping into the spotlight.",
        "Expressive, comfortable center stage",
        "Unassuming, prefers staying out of the spotlight",
    ),
    15: (
        "Baseline tendency toward upbeat mood, laughter, playfulness, and radiating optimism.",
        "Upbeat, playful, quick to laugh and uplift",
        "Serious-minded, subdued, less overtly buoyant",
    ),
    16: (
        "Openness to progressive social norms, questioning authority, and flexible moral viewpoints.",
        "Progressive, questioning of strict orthodoxy",
        "Traditional, values established rules and norms",
    ),
    17: (
        "Sensitivity to beauty in art, music, poetry, nature, and aesthetic detail.",
        "Aesthetically attuned, moved by art and nature",
        "Utilitarian, less drawn to artistic expression",
    ),
    18: (
        "Attunement to others' feelings, compassion for hardship, and readiness to help.",
        "Compassionate, attentive to others' needs",
        "Cool-headed, keeps emotional distance",
    ),
    19: (
        "Willingness to invest sustained effort, go beyond minimums, and commit fully to tasks.",
        "Industrious, thorough, goes the extra mile",
        "Measured effort, does what is sufficient",
    ),
    20: (
        "Habit of pausing to weigh consequences, check facts, and deliberate before acting.",
        "Deliberate, forward-looking, weighs risks first",
        "Spontaneous, acts quickly on immediate impulse",
    ),
    21: (
        "Readiness to use charm, strategic flattery, or leverage to steer people and outcomes.",
        "Tactical, persuasive, willing to leverage others",
        "Straightforward, avoids social maneuvering",
    ),
    22: (
        "Modesty about personal status and seeing yourself as equal rather than superior to others.",
        "Grounded, modest, egalitarian toward others",
        "Status-conscious, views self as above average",
    ),
    23: (
        "Tendency to turn inward, examine your inner life, daydream, and reflect on meaning.",
        "Reflective, imaginative, inwardly observant",
        "Externally focused, seldom lost in thought",
    ),
    24: (
        "Commitment to truthfulness, keeping promises, and aligning actions with conscience.",
        "Candid, promise-keeping, conscience-guided",
        "Flexible with truth or commitments under pressure",
    ),
    25: (
        "Tendency to give in to cravings, splurges, and immediate appetites.",
        "Appetite-driven, indulgent, tempted by excess",
        "Self-restrained, resists cravings easily",
    ),
    26: (
        "Ability to start tasks promptly without procrastination or needing external pressure.",
        "Self-starting, punctual, gets to work at once",
        "Needs momentum or nudges to get started",
    ),
    27: (
        "Appetite for physical or high-stakes thrills, danger, and bold, boundary-pushing action.",
        "Daredevil, thrill-seeking, embraces physical risk",
        "Safety-minded, avoids unnecessary physical risk",
    ),
    28: (
        "Preference for an unhurried tempo, steady pacing, and letting events unfold without rush.",
        "Unhurried, steady-paced, protective of downtime",
        "Hurried, restless, rarely slows down",
    ),
}

TRAIT_DESCRIPTIONS: dict[int, tuple[str, str, str, str]] = {
    1: (
        "Neuroticism",
        "Emotional reactivity, vigilance to threat or frustration, and assertive emotional expression.",
        "Emotionally reactive, intense, and quick to detect friction",
        "Calm, steady, less ruffled by stress or confrontation",
    ),
    2: (
        "Sociability",
        "Warmth, positive social energy, empathy, and comfort connecting with people.",
        "Warm, socially energized, upbeat, and empathetic",
        "Quiet, self-contained, and socially selective",
    ),
    3: (
        "Conscientiousness",
        "Organized follow-through, self-efficacy, work ethic, and steady task execution.",
        "Organized, disciplined, dependable, and purposeful",
        "Flexible, improvised, and less bound by structure",
    ),
    4: (
        "Integrity",
        "Fairness, honesty, and reluctance to bend rules or manipulate others for personal gain.",
        "Principled, candid, and rule-honoring",
        "Strategic, pragmatic, and willing to bend norms",
    ),
    5: (
        "Openness to Experience",
        "Intellectual curiosity, aesthetic sensitivity, introspection, and appetite for new ideas.",
        "Curious, reflective, imaginative, and open to change",
        "Practical, concrete, and grounded in the familiar",
    ),
    6: (
        "Impulsivity",
        "Spontaneous, thrill-seeking, and appetite-driven action versus deliberate restraint.",
        "Spontaneous, thrill-seeking, and fast-moving",
        "Measured, cautious, and deliberate before acting",
    ),
}

META_DESCRIPTIONS: dict[int, tuple[str, str, str, str]] = {
    1: (
        "Stability",
        "Emotional steadiness paired with organized follow-through (low Neuroticism + high Conscientiousness).",
        "Grounded, composed, and structured under pressure",
        "Sensitive, reactive, and loosely structured",
    ),
    2: (
        "Plasticity",
        "Exploratory engagement with both people and ideas (high Sociability + high Openness to Experience).",
        "Socially engaging, curious, and drawn to novelty",
        "Reserved, steady, and anchored in familiar routines",
    ),
    3: (
        "Disinhibition",
        "Unconstrained, spontaneous, boundary-pushing action (high Impulsivity + low Integrity).",
        "Unfiltered, thrill-oriented, and rule-flexible",
        "Restrained, conscientious, and rule-conscious",
    ),
}


def download_all() -> None:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    for name, url in OSF_FILES.items():
        dest = CACHE_DIR / name
        if dest.exists() and dest.stat().st_size > 0:
            print(f"[cache] {name} ({dest.stat().st_size:,} bytes)")
            continue
        print(f"[fetch] {name} <- {url}")
        part = CACHE_DIR / f"{name}.part"
        for attempt in range(1, 6):
            try:
                subprocess.run(
                    [
                        "curl",
                        "-fSL",
                        "-C",
                        "-",
                        "--speed-limit",
                        "1024",
                        "--speed-time",
                        "15",
                        "--connect-timeout",
                        "20",
                        "--max-time",
                        "240",
                        "-o",
                        str(part),
                        url,
                    ],
                    check=True,
                )
                part.rename(dest)
                break
            except subprocess.CalledProcessError:
                print(f"[retry] {name} attempt {attempt}/5")
                if attempt == 5:
                    raise
        print(f"[saved] {name} ({dest.stat().st_size:,} bytes)")


def strip_label(raw: str) -> tuple[int, str]:
    m = re.match(r"^\s*(\d+)\s*\((.+)\)\s*$", str(raw))
    if not m:
        raise ValueError(f"Unexpected label format: {raw!r}")
    return int(m.group(1)), m.group(2).strip()


def to_numpy_matrix(obj: Any) -> tuple[np.ndarray, list[str]]:
    """Extract 2D numpy float array and column names from an rdata xarray/numpy object."""
    if hasattr(obj, "values") and hasattr(obj, "coords"):
        arr = np.asarray(obj.values, dtype=float)
        # Try extracting dim_1 or columns
        cols = []
        for coord_name in obj.coords:
            vals = list(obj.coords[coord_name].values)
            if len(vals) == arr.shape[1]:
                cols = [str(v) for v in vals]
                break
        if not cols:
            cols = [str(i) for i in range(arr.shape[1])]
        return arr, cols
    arr = np.asarray(obj, dtype=float)
    return arr, [str(i) for i in range(arr.shape[1])]


def to_membership_vector(obj: Any) -> np.ndarray:
    if hasattr(obj, "values"):
        arr = np.asarray(obj.values).astype(int).ravel()
    else:
        arr = np.asarray(obj).astype(int).ravel()
    return arr


def build_simple_loadings(full_loadings: np.ndarray, wc_1based: np.ndarray) -> np.ndarray:
    """Zero out cross-loadings outside each node's assigned 1-based community."""
    simple = np.zeros_like(full_loadings, dtype=float)
    for row_idx, comm in enumerate(wc_1based):
        simple[row_idx, int(comm) - 1] = full_loadings[row_idx, int(comm) - 1]
    return simple


def compute_percentiles(values: np.ndarray) -> dict[str, Any]:
    """Compute population mean, sample SD (ddof=1), and 101 quantile points p0..p100."""
    mean = float(np.mean(values))
    sd = float(np.std(values, ddof=1))
    qs = np.percentile(values, np.arange(0, 101, 1))
    return {
        "mean": round(mean, 6),
        "sd": round(sd, 6),
        "quantiles": [round(float(x), 5) for x in qs],
    }


def main() -> None:
    download_all()

    # 1. Read key and loadings CSVs
    key_df = pd.read_csv(CACHE_DIR / "tga_ipip_key.csv")
    l1_load_df = pd.read_csv(CACHE_DIR / "level-1_loadings.csv")
    l2_load_df = pd.read_csv(CACHE_DIR / "level-2_loadings.csv")
    l3_load_df = pd.read_csv(CACHE_DIR / "level-3_loadings.csv")

    assert len(key_df) == 221, f"Expected 221 items, got {len(key_df)}"
    assert l1_load_df.shape == (221, 28), f"Unexpected L1 shape: {l1_load_df.shape}"
    assert l2_load_df.shape == (28, 6), f"Unexpected L2 shape: {l2_load_df.shape}"
    assert l3_load_df.shape == (6, 3), f"Unexpected L3 shape: {l3_load_df.shape}"

    # 2. Parse RData networks & memberships
    parsed = rdata.read_rda(CACHE_DIR / "full_tga_ipip_results.RData")
    ega1 = parsed["ega_first_level"]
    ega2 = parsed["ega_second_level"]
    ega3 = parsed["ega_third_level"]

    net1_raw, net1_cols = to_numpy_matrix(ega1["network"])
    wc1 = to_membership_vector(ega1["wc"])
    net2_raw, net2_cols = to_numpy_matrix(ega2["network"])
    wc2 = to_membership_vector(ega2["wc"])
    net3_raw, net3_cols = to_numpy_matrix(ega3["network"])
    wc3 = to_membership_vector(ega3["wc"])

    assert net1_raw.shape == (221, 221)
    assert net2_raw.shape == (28, 28)
    assert net3_raw.shape == (6, 6)
    assert len(wc1) == 221 and len(wc2) == 28 and len(wc3) == 6

    # 3. Parse key assignments (1-based indices)
    facet_idx_name = [strip_label(x) for x in key_df["first_level"]]
    trait_idx_name = [strip_label(x) for x in key_df["second_level"]]
    meta_idx_name = [strip_label(x) for x in key_df["third_level"]]

    key_df["facet_idx"] = [x[0] for x in facet_idx_name]
    key_df["facet_name"] = [x[1] for x in facet_idx_name]
    key_df["trait_idx"] = [x[0] for x in trait_idx_name]
    key_df["trait_name"] = [x[1] for x in trait_idx_name]
    key_df["meta_idx"] = [x[0] for x in meta_idx_name]
    key_df["meta_name"] = [x[1] for x in meta_idx_name]

    assert np.array_equal(wc1, key_df["facet_idx"].to_numpy()), "wc1 mismatch with tga_ipip_key.csv"

    # 4. Load N=149,337 empirical items and published raw scores
    print("[load] Reading N=149,337 item & score matrices...")
    items_df = pd.read_csv(CACHE_DIR / "level-1_ipip_items_final.csv")
    l1_scores_pub = pd.read_csv(CACHE_DIR / "level-1_scores.csv").to_numpy(dtype=float)
    l2_scores_pub = pd.read_csv(CACHE_DIR / "level-2_scores.csv").to_numpy(dtype=float)
    l3_scores_pub = pd.read_csv(CACHE_DIR / "level-3_scores.csv").to_numpy(dtype=float)

    n_resp = len(items_df)
    print(f"[info] Loaded {n_resp:,} respondents.")
    assert items_df.shape[1] == 221
    assert l1_scores_pub.shape == (n_resp, 28)
    assert l2_scores_pub.shape == (n_resp, 6)
    assert l3_scores_pub.shape == (n_resp, 3)

    # Check item column order matches net1_cols and key_df
    assert list(items_df.columns) == net1_cols, "Item CSV columns != ega_first_level network columns"

    items_mat = items_df.to_numpy(dtype=float)  # already empirically direction-aligned (1..5)

    # Verify whether items_df has empirical direction applied (reverse items flipped vs 1..5):
    # Check raw L1 recomputation against published level-1_scores.csv
    l1_full = l1_load_df.to_numpy(dtype=float)
    l2_full = l2_load_df.to_numpy(dtype=float)
    l3_full = l3_load_df.to_numpy(dtype=float)

    l1_simple_raw = build_simple_loadings(l1_full, wc1)
    l2_simple_raw = build_simple_loadings(l2_full, wc2)
    l3_simple_raw = build_simple_loadings(l3_full, wc3)

    def scale_mat(m: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        mu = np.mean(m, axis=0)
        sd = np.std(m, axis=0, ddof=1)
        return (m - mu) / sd, mu, sd

    items_z, items_mu, items_sd = scale_mat(items_mat)
    l1_recomp_raw = items_z @ l1_simple_raw
    err_l1 = float(np.max(np.abs(l1_recomp_raw - l1_scores_pub)))

    l1_z, l1_mu_raw, l1_sd_raw = scale_mat(l1_recomp_raw)
    l2_recomp_raw = l1_z @ l2_simple_raw
    err_l2 = float(np.max(np.abs(l2_recomp_raw - l2_scores_pub)))

    l2_z, l2_mu_raw, l2_sd_raw = scale_mat(l2_recomp_raw)
    l3_recomp_raw = l2_z @ l3_simple_raw
    err_l3 = float(np.max(np.abs(l3_recomp_raw - l3_scores_pub)))

    print(f"[verify] Raw EGAnet reproduction max abs diff -> L1: {err_l1:.2e}, L2: {err_l2:.2e}, L3: {err_l3:.2e}")
    assert err_l1 < 1e-4 and err_l2 < 1e-4 and err_l3 < 1e-4, "Score reproduction exceeded 1e-4 tolerance!"

    # 5. Derive exact sign alignment vectors from tga_ipip_key.csv (22_Align_Levels.R)
    # Level 1 facet flips: compare key_df['first_loadings'] sign vs l1_simple_raw assigned loading sign
    l1_assigned_raw = np.array([l1_simple_raw[i, wc1[i] - 1] for i in range(221)])
    l1_assigned_aligned = key_df["first_loadings"].to_numpy(dtype=float)

    facet_flip = np.ones(28, dtype=float)
    for f in range(1, 29):
        mask = wc1 == f
        ratios = np.sign(l1_assigned_aligned[mask]) * np.sign(l1_assigned_raw[mask])
        # Non-zero loadings should all agree on flip sign (+1 or -1)
        nonzero = ratios[ratios != 0]
        assert np.all(nonzero == nonzero[0]), f"Inconsistent flip signs inside facet {f}"
        facet_flip[f - 1] = float(nonzero[0])

    print(f"[align] Flipped Level-1 facets (1-based): {[i+1 for i, s in enumerate(facet_flip) if s < 0]}")

    # Level 2 trait flips: compare key_df['second_loadings'] sign vs (facet_flip * l2_assigned_raw)
    # Remember: if facet f flipped at L1, its score negated, so L2 loading row f negates too before checking L2 trait flip!
    l2_simple_after_l1 = l2_simple_raw * facet_flip[:, None]
    trait_flip = np.ones(6, dtype=float)
    for t in range(1, 7):
        facet_rows = np.where(wc2 == t)[0]
        # Look up expected aligned second_loadings per facet from key_df
        expected_signs = []
        raw_signs = []
        for f_row in facet_rows:
            exp_val = key_df.loc[key_df["facet_idx"] == (f_row + 1), "second_loadings"].iloc[0]
            raw_val = l2_simple_after_l1[f_row, t - 1]
            if abs(exp_val) > 1e-6 and abs(raw_val) > 1e-6:
                expected_signs.append(np.sign(exp_val))
                raw_signs.append(np.sign(raw_val))
        prod = np.array(expected_signs) * np.array(raw_signs)
        assert np.all(prod == prod[0]), f"Inconsistent L2 flip signs for trait {t}"
        trait_flip[t - 1] = float(prod[0])

    print(f"[align] Flipped Level-2 traits (1-based): {[i+1 for i, s in enumerate(trait_flip) if s < 0]}")

    # Level 3 meta-trait flips: compare key_df['third_loadings'] sign vs (trait_flip * l3_assigned_raw)
    l3_simple_after_l2 = l3_simple_raw * trait_flip[:, None]
    meta_flip = np.ones(3, dtype=float)
    for m in range(1, 4):
        trait_rows = np.where(wc3 == m)[0]
        expected_signs = []
        raw_signs = []
        for t_row in trait_rows:
            exp_val = key_df.loc[key_df["trait_idx"] == (t_row + 1), "third_loadings"].iloc[0]
            raw_val = l3_simple_after_l2[t_row, m - 1]
            if abs(exp_val) > 1e-6 and abs(raw_val) > 1e-6:
                expected_signs.append(np.sign(exp_val))
                raw_signs.append(np.sign(raw_val))
        prod = np.array(expected_signs) * np.array(raw_signs)
        assert np.all(prod == prod[0]), f"Inconsistent L3 flip signs for meta-trait {m}"
        meta_flip[m - 1] = float(prod[0])

    print(f"[align] Flipped Level-3 meta-traits (1-based): {[i+1 for i, s in enumerate(meta_flip) if s < 0]}")

    # Apply consistent sign alignment across loadings, networks, and population scores
    l1_simple_aligned = l1_simple_raw * facet_flip[None, :]
    l2_simple_aligned = l2_simple_raw * facet_flip[:, None] * trait_flip[None, :]
    l3_simple_aligned = l3_simple_raw * trait_flip[:, None] * meta_flip[None, :]

    # Verify that level-1_ipip_items_final.csv contains raw 1..5 Likert answers and that
    # tga_ipip_key.csv's aligned `first_loadings` already encodes reverse polarity (`reverse == (first_loadings < 0)`).
    rev_mismatch = key_df[(key_df["reverse"] == True) & (key_df["first_loadings"] > 0)]
    pos_mismatch = key_df[(key_df["reverse"] == False) & (key_df["first_loadings"] < 0)]
    assert len(rev_mismatch) == 0 and len(pos_mismatch) == 0, "Sign mismatch between reverse and first_loadings!"

    anx151_idx = int(key_df.index[key_df["item"] == "Anxiety_151"][0])
    c_test = float(np.corrcoef(items_mat[:, 0], items_mat[:, anx151_idx])[0, 1])
    print(f"[verify] Raw Likert correlation Anxiety_1 vs Anxiety_151 (reverse=True): {c_test:.3f}")
    assert c_test < -0.2, f"Expected negative raw correlation for reverse-worded item, got {c_test}"

    # Verify our aligned simple loadings match tga_ipip_key.csv rounded values!
    for i in range(221):
        f_col = wc1[i] - 1
        assert abs(round(l1_simple_aligned[i, f_col], 3) - key_df["first_loadings"].iloc[i]) <= 0.0011, (
            f"L1 loading mismatch at item {i}: {l1_simple_aligned[i, f_col]} vs {key_df['first_loadings'].iloc[i]}"
        )
    for f in range(28):
        t_col = wc2[f] - 1
        exp_t = key_df.loc[key_df["facet_idx"] == (f + 1), "second_loadings"].iloc[0]
        assert abs(round(l2_simple_aligned[f, t_col], 3) - exp_t) <= 0.0011, (
            f"L2 loading mismatch at facet {f+1}: {l2_simple_aligned[f, t_col]} vs {exp_t}"
        )
    for t in range(6):
        m_col = wc3[t] - 1
        exp_m = key_df.loc[key_df["trait_idx"] == (t + 1), "third_loadings"].iloc[0]
        assert abs(round(l3_simple_aligned[t, m_col], 3) - exp_m) <= 0.0011, (
            f"L3 loading mismatch at trait {t+1}: {l3_simple_aligned[t, m_col]} vs {exp_m}"
        )
    print("[verify] All aligned L1/L2/L3 loadings match tga_ipip_key.csv to 3 decimals!")

    # Align network matrices symmetrically
    net1_aligned = net1_raw.copy()  # item-level network was estimated on empirically-directed items_df
    net2_aligned = net2_raw * np.outer(facet_flip, facet_flip)
    net3_aligned = net3_raw * np.outer(trait_flip, trait_flip)

    # Sanity check key domain edge polarities after alignment!
    # Facet 1 = Anxiety, Facet 5 = Anger, Facet 28 = Calmness, Facet 12 = Excitement-seeking, Facet 20 = Cautiousness
    e_anx_ang = net2_aligned[0, 4]
    e_anx_calm = net2_aligned[0, 27]
    e_exc_caut = net2_aligned[11, 19]
    print(f"[verify] Aligned Facet Edges -> Anxiety-Anger: {e_anx_ang:+.3f}, Anxiety-Calmness: {e_anx_calm:+.3f}, Excitement-Cautiousness: {e_exc_caut:+.3f}")
    assert e_anx_ang > 0, "Expected positive partial corr between Anxiety and Anger!"

    # Trait 1=Neuroticism, 2=Sociability, 3=Conscientiousness, 4=Integrity, 5=Openness, 6=Impulsivity
    print(
        f"[verify] Aligned L3 Loadings -> Neurot->Stab: {l3_simple_aligned[0,0]:+.3f}, "
        f"Consc->Stab: {l3_simple_aligned[2,0]:+.3f}, "
        f"Integ->Disinh: {l3_simple_aligned[3,2]:+.3f}, "
        f"Impuls->Disinh: {l3_simple_aligned[5,2]:+.3f}"
    )
    assert l3_simple_aligned[0, 0] < 0 and l3_simple_aligned[2, 0] > 0
    assert l3_simple_aligned[1, 1] > 0 and l3_simple_aligned[4, 1] > 0
    assert l3_simple_aligned[3, 2] < 0 and l3_simple_aligned[5, 2] > 0

    # Compute aligned population scores across all 149,337 respondents
    l1_scores_aligned = items_z @ l1_simple_aligned
    l1_z_aligned, l1_mu_aligned, l1_sd_aligned = scale_mat(l1_scores_aligned)
    l2_scores_aligned = l1_z_aligned @ l2_simple_aligned
    l2_z_aligned, l2_mu_aligned, l2_sd_aligned = scale_mat(l2_scores_aligned)
    l3_scores_aligned = l2_z_aligned @ l3_simple_aligned

    # Compute empirical 3x3 partial correlations among the 3 aligned meta-traits
    cov_m = np.cov(l3_scores_aligned, rowvar=False)
    prec_m = np.linalg.inv(cov_m)
    d_m = np.sqrt(np.diag(prec_m))
    pcor_m = -prec_m / np.outer(d_m, d_m)
    np.fill_diagonal(pcor_m, 0.0)
    print(f"[info] Meta-trait 3x3 empirical partial correlations:\n{np.round(pcor_m, 4)}")

    # 6. Select 84-item Short Form (top 3 by |first_loadings| per facet) & validate on N=149,337
    short_indices_set: set[int] = set()
    facet_short_indices: dict[int, list[int]] = {}
    for f in range(1, 29):
        f_item_idxs = np.where(wc1 == f)[0]
        # Sort descending by |aligned L1 loading|
        ranked = sorted(
            f_item_idxs.tolist(),
            key=lambda idx: abs(l1_simple_aligned[idx, f - 1]),
            reverse=True,
        )
        top3 = sorted(ranked[:3])
        facet_short_indices[f] = top3
        short_indices_set.update(top3)

    assert len(short_indices_set) == 84, f"Expected 84 short-form items, got {len(short_indices_set)}"

    # Compute short-form scores for all N=149,337 respondents
    short_mask = np.zeros(221, dtype=bool)
    short_mask[list(short_indices_set)] = True
    l1_simple_short = l1_simple_aligned.copy()
    l1_simple_short[~short_mask, :] = 0.0

    l1_short_scores = items_z @ l1_simple_short
    l1_short_z, l1_short_mu, l1_short_sd = scale_mat(l1_short_scores)
    l2_short_scores = l1_short_z @ l2_simple_aligned
    l2_short_z, l2_short_mu, l2_short_sd = scale_mat(l2_short_scores)
    l3_short_scores = l2_short_z @ l3_simple_aligned

    facet_r = [
        float(np.corrcoef(l1_scores_aligned[:, f], l1_short_scores[:, f])[0, 1])
        for f in range(28)
    ]
    trait_r = [
        float(np.corrcoef(l2_scores_aligned[:, t], l2_short_scores[:, t])[0, 1])
        for t in range(6)
    ]
    meta_r = [
        float(np.corrcoef(l3_scores_aligned[:, m], l3_short_scores[:, m])[0, 1])
        for m in range(3)
    ]
    print(f"[short-form] Facet r range: [{min(facet_r):.3f}, {max(facet_r):.3f}], mean={np.mean(facet_r):.3f}")
    print(f"[short-form] Trait r: {[round(x, 3) for x in trait_r]}")
    print(f"[short-form] Meta  r: {[round(x, 3) for x in meta_r]}")

    # 7. Assemble JSON model bundle
    items_json = []
    for idx in range(221):
        row = key_df.iloc[idx]
        f_id = int(row["facet_idx"])
        t_id = int(row["trait_idx"])
        m_id = int(row["meta_idx"])
        items_json.append(
            {
                "index": idx,
                "id": f"item_{int(row['number']):03d}",
                "number": int(row["number"]),
                "code": str(row["item"]),
                "text": str(row["description"]),
                "reverse": bool(row["reverse"]),
                "facetId": f"f_{f_id:02d}",
                "traitId": f"t_{t_id}",
                "metaTraitId": f"m_{m_id}",
                "firstLoading": round(float(l1_simple_aligned[idx, f_id - 1]), 6),
                "isShortForm": idx in short_indices_set,
                "popMean": round(float(items_mu[idx]), 6),
                "popSd": round(float(items_sd[idx]), 6),
            }
        )

    facets_json = []
    for f in range(1, 29):
        rows_f = key_df[key_df["facet_idx"] == f]
        f_name = str(rows_f["facet_name"].iloc[0])
        t_id = int(rows_f["trait_idx"].iloc[0])
        m_id = int(rows_f["meta_idx"].iloc[0])
        f_item_ids = [items_json[i]["id"] for i in np.where(wc1 == f)[0]]
        f_short_ids = [items_json[i]["id"] for i in facet_short_indices[f]]
        summary, high_pole, low_pole = FACET_DESCRIPTIONS[f]
        facets_json.append(
            {
                "index": f - 1,
                "id": f"f_{f:02d}",
                "number": f,
                "name": f_name,
                "traitId": f"t_{t_id}",
                "metaTraitId": f"m_{m_id}",
                "secondLoading": round(float(l2_simple_aligned[f - 1, t_id - 1]), 6),
                "itemIds": f_item_ids,
                "shortItemIds": f_short_ids,
                "shortFormR": round(facet_r[f - 1], 4),
                "fullNorm": compute_percentiles(l1_scores_aligned[:, f - 1]),
                "shortNorm": compute_percentiles(l1_short_scores[:, f - 1]),
                "plainSummary": summary,
                "highPole": high_pole,
                "lowPole": low_pole,
            }
        )

    traits_json = []
    for t in range(1, 7):
        rows_t = key_df[key_df["trait_idx"] == t]
        m_id = int(rows_t["meta_idx"].iloc[0])
        t_name, summary, high_pole, low_pole = TRAIT_DESCRIPTIONS[t]
        f_ids = [f"f_{int(f):02d}" for f in (np.where(wc2 == t)[0] + 1)]
        traits_json.append(
            {
                "index": t - 1,
                "id": f"t_{t}",
                "number": t,
                "name": t_name,
                "metaTraitId": f"m_{m_id}",
                "thirdLoading": round(float(l3_simple_aligned[t - 1, m_id - 1]), 6),
                "facetIds": f_ids,
                "shortFormR": round(trait_r[t - 1], 4),
                "fullNorm": compute_percentiles(l2_scores_aligned[:, t - 1]),
                "shortNorm": compute_percentiles(l2_short_scores[:, t - 1]),
                "plainSummary": summary,
                "highPole": high_pole,
                "lowPole": low_pole,
            }
        )

    meta_json = []
    for m in range(1, 4):
        m_name, summary, high_pole, low_pole = META_DESCRIPTIONS[m]
        t_ids = [f"t_{int(t)}" for t in (np.where(wc3 == m)[0] + 1)]
        meta_json.append(
            {
                "index": m - 1,
                "id": f"m_{m}",
                "number": m,
                "name": m_name,
                "traitIds": t_ids,
                "shortFormR": round(meta_r[m - 1], 4),
                "fullNorm": compute_percentiles(l3_scores_aligned[:, m - 1]),
                "shortNorm": compute_percentiles(l3_short_scores[:, m - 1]),
                "plainSummary": summary,
                "highPole": high_pole,
                "lowPole": low_pole,
            }
        )

    def extract_sparse_edges(mat: np.ndarray, ids: list[str], min_abs: float = 1e-6) -> list[dict[str, Any]]:
        edges = []
        n = len(ids)
        for i in range(n):
            for j in range(i + 1, n):
                w = float(mat[i, j])
                if abs(w) >= min_abs:
                    edges.append({"source": ids[i], "target": ids[j], "weight": round(w, 5)})
        return edges

    facet_edges = extract_sparse_edges(net2_aligned, [f["id"] for f in facets_json], min_abs=1e-5)
    trait_edges = extract_sparse_edges(net3_aligned, [t["id"] for t in traits_json], min_abs=1e-5)
    meta_edges = extract_sparse_edges(pcor_m, [m["id"] for m in meta_json], min_abs=1e-5)
    # Keep item-level edges >= 0.08 so the 221-item plane renders crisply and keeps JSON lean
    item_edges = extract_sparse_edges(net1_aligned, [it["id"] for it in items_json], min_abs=0.08)

    model_bundle = {
        "meta": {
            "title": "Revisiting the IPIP-NEO Personality Hierarchy with Taxonomic Graph Analysis",
            "authors": "Samo, Garrido, Abad, Golino, McAbee, & Christensen (2025)",
            "journal": "European Journal of Personality",
            "doi": "10.1177/08902070251352590",
            "osfUrl": "https://osf.io/hwpa9/",
            "license": "CC-BY-4.0",
            "sampleSize": n_resp,
            "shortFormItems": 84,
            "fullFormItems": 221,
            "meanShortFormFacetR": round(float(np.mean(facet_r)), 4),
            "minShortFormFacetR": round(float(min(facet_r)), 4),
        },
        "items": items_json,
        "facets": facets_json,
        "traits": traits_json,
        "metaTraits": meta_json,
        "edges": {
            "facets": facet_edges,
            "traits": trait_edges,
            "metaTraits": meta_edges,
            "items": item_edges,
        },
    }

    OUT_MODEL.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_MODEL, "w", encoding="utf-8") as fh:
        json.dump(model_bundle, fh, separators=(",", ":"))
    print(f"[write] {OUT_MODEL} ({OUT_MODEL.stat().st_size:,} bytes)")
    print(
        f"[edges] facets={len(facet_edges)}, traits={len(trait_edges)}, "
        f"meta={len(meta_edges)}, items(|w|>=0.08)={len(item_edges)}"
    )

    # 8. Build 5 Golden Test Vectors (raw user Likert 1..5 inputs directly)
    sample_rows = [0, 1234, 25000, 75000, 140000]
    golden_cases = []
    for r_idx in sample_rows:
        emp_vec = items_mat[r_idx]
        raw_answers = {}
        for i in range(221):
            raw_answers[items_json[i]["id"]] = int(round(emp_vec[i]))
        golden_cases.append(
            {
                "caseId": f"respondent_{r_idx}",
                "rawAnswers": raw_answers,
                "expectedFull": {
                    "facets": [round(float(x), 6) for x in l1_scores_aligned[r_idx]],
                    "traits": [round(float(x), 6) for x in l2_scores_aligned[r_idx]],
                    "metaTraits": [round(float(x), 6) for x in l3_scores_aligned[r_idx]],
                },
                "expectedShort": {
                    "facets": [round(float(x), 6) for x in l1_short_scores[r_idx]],
                    "traits": [round(float(x), 6) for x in l2_short_scores[r_idx]],
                    "metaTraits": [round(float(x), 6) for x in l3_short_scores[r_idx]],
                },
            }
        )

    with open(OUT_GOLDEN, "w", encoding="utf-8") as fh:
        json.dump({"cases": golden_cases}, fh, indent=2)
    print(f"[write] {OUT_GOLDEN} ({OUT_GOLDEN.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
