"""Two technical-validation analyses over venue-level scene vectors:

(A) Minimum-venue reliability (bootstrap). For H3 r7 cells with enough
venues, repeatedly subsample N venues (N = 10, 20, 50, 100, 200) and measure
the cosine similarity between the subsample's mean scene vector and the
cell's full-sample mean. The results help users choose an appropriate
minimum venue count for their analysis; aggregate outputs retain n_venues.

(B) Cross-resolution sensitivity. H3 r6/r7/r8 nest exactly, so for each
coarser cell we can compare its own (venue-weighted) mean scene vector
against the *unweighted* average of its finer children's mean vectors --
this measures how much a scene estimate shifts under a change in spatial
resolution alone (not a claim about tract/ZCTA, which don't nest with H3 and
would need an area-overlap crosswalk -- left as a follow-up).

Input:  <processed_dir>/04_venue_scenes.parquet
Output: results/files/09_spatial_stability_bootstrap_<source>.csv
        results/files/09_resolution_sensitivity_<source>.csv
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from config import FILES_DIR, SCENE_COLUMNS, get_paths
from utils import ensure_dir, source_arg_parser

BOOTSTRAP_NS = [10, 20, 50, 100, 200]
N_REPS = 50
MIN_VENUES_FOR_FULL = 200
MAX_CELLS_SAMPLED = 300
RNG_SEED = 20260824


def cosine_sim(a: np.ndarray, b: np.ndarray) -> float:
    denom = np.linalg.norm(a) * np.linalg.norm(b)
    return float(np.dot(a, b) / denom) if denom > 0 else np.nan


def run_bootstrap(venue_scenes: pd.DataFrame) -> pd.DataFrame:
    rng = np.random.default_rng(RNG_SEED)
    scene_mat = venue_scenes[SCENE_COLUMNS].to_numpy(dtype=float)
    cell_ids = venue_scenes["h3_r7"].to_numpy()

    counts = pd.Series(cell_ids).value_counts()
    eligible_cells = counts[counts >= MIN_VENUES_FOR_FULL].index.tolist()
    if len(eligible_cells) > MAX_CELLS_SAMPLED:
        eligible_cells = list(rng.choice(eligible_cells, size=MAX_CELLS_SAMPLED, replace=False))

    records = []
    for cell in eligible_cells:
        idx = np.where(cell_ids == cell)[0]
        cell_vectors = scene_mat[idx]
        full_mean = cell_vectors.mean(axis=0)
        for n in BOOTSTRAP_NS:
            if n > len(cell_vectors):
                continue
            for _ in range(N_REPS):
                sub_idx = rng.choice(len(cell_vectors), size=n, replace=False)
                sub_mean = cell_vectors[sub_idx].mean(axis=0)
                records.append({
                    "cell": cell,
                    "n": n,
                    "cosine": cosine_sim(sub_mean, full_mean),
                    "l2_distance": float(np.linalg.norm(sub_mean - full_mean)),
                })

    df = pd.DataFrame(records)
    summary = (
        df.groupby("n")
        .agg(
            median_cosine=("cosine", "median"),
            p10_cosine=("cosine", lambda s: s.quantile(0.10)),
            median_l2=("l2_distance", "median"),
            p90_l2=("l2_distance", lambda s: s.quantile(0.90)),
            n_draws=("cosine", "count"),
        )
        .reset_index()
        .sort_values("n")
    )

    # Note: cosine similarity saturates very quickly (median > 0.999 even at
    # N=10) because scene vectors are dominated by a shared baseline across
    # venues -- it is a lenient metric here. L2 distance to the full-sample
    # mean is reported alongside it as a less saturated diagnostic. Neither
    # metric defines a universal cutoff for every downstream analysis.
    return summary


def run_resolution_sensitivity(venue_scenes: pd.DataFrame) -> pd.DataFrame:
    rows = []
    for fine_res, coarse_res in [(8, 7), (7, 6)]:
        fine_col, coarse_col = f"h3_r{fine_res}", f"h3_r{coarse_res}"
        fine_means = venue_scenes.groupby(fine_col)[SCENE_COLUMNS].mean()
        fine_means[coarse_col] = venue_scenes.drop_duplicates(fine_col).set_index(fine_col)[coarse_col]
        coarse_means = venue_scenes.groupby(coarse_col)[SCENE_COLUMNS].mean()

        unweighted_from_children = fine_means.groupby(coarse_col)[SCENE_COLUMNS].mean()
        common = coarse_means.index.intersection(unweighted_from_children.index)

        sims = [
            cosine_sim(
                coarse_means.loc[cid].to_numpy(dtype=float),
                unweighted_from_children.loc[cid].to_numpy(dtype=float),
            )
            for cid in common
        ]
        sims = [s for s in sims if not np.isnan(s)]
        rows.append({
            "comparison": f"r{coarse_res} (weighted) vs. r{fine_res} children (unweighted mean)",
            "n_cells": len(sims),
            "median_cosine": float(np.median(sims)) if sims else np.nan,
            "p10_cosine": float(np.percentile(sims, 10)) if sims else np.nan,
        })
    return pd.DataFrame(rows)


def main() -> None:
    args = source_arg_parser(__doc__).parse_args()
    paths = get_paths(args.source)
    out_dir = paths["processed_dir"]
    ensure_dir(FILES_DIR)

    venue_scenes = pd.read_parquet(out_dir / "04_venue_scenes.parquet")

    bootstrap_summary = run_bootstrap(venue_scenes)
    bootstrap_path = FILES_DIR / f"09_spatial_stability_bootstrap_{args.source}.csv"
    bootstrap_summary.to_csv(bootstrap_path, index=False)
    print(f"[{args.source}] Bootstrap reliability by N:\n{bootstrap_summary.to_string(index=False)}")
    print(f"  -> {bootstrap_path}")

    resolution_summary = run_resolution_sensitivity(venue_scenes)
    resolution_path = FILES_DIR / f"09_resolution_sensitivity_{args.source}.csv"
    resolution_summary.to_csv(resolution_path, index=False)
    print(f"  Cross-resolution sensitivity:\n{resolution_summary.to_string(index=False)}")
    print(f"  -> {resolution_path}")


if __name__ == "__main__":
    main()
