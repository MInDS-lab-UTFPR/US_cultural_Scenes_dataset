"""How far does each Google category's assigned scene vector move when the
embedding model of the Yelp -> Google hop is swapped?

For every Google category, the distance is the Euclidean distance between the
15-d scene vector assigned by a model (step 11) and the one assigned by the
baseline model (all-MiniLM-L6-v2, which produced the released table). Scores run
from 1 to 5, so the largest possible distance is sqrt(15 * 4^2) ~ 15.5, and a
distance of 0 means the category kept its exact vector.

For the real corpus a gate first checks that the baseline re-run reproduces the
released mapping table (exit status 1 on failure unless --allow-baseline-mismatch);
without it, distances to the baseline would not describe the released data.
Distances are summarised for each category once ("unweighted") and weighted by the
number of venues carrying each category ("venue-weighted"): the weighted figures
describe the venues of the released data rather than the category list.

Input:  <processed_dir>/11_*.parquet, <processed_dir>/02_poi_categories_long.parquet,
        <mapping> (csv)
Output: results/files/12_category_distances_<source>.csv
            (category, n_venues, model, distance, baseline_leaf, model_leaf)
        results/files/12_distance_summary_<source>.csv
        results/files/12_largest_distances_<source>.csv
"""

from __future__ import annotations

import sys

import numpy as np
import pandas as pd

from config import BASELINE_MODEL, FILES_DIR, SCENE_COLUMNS, get_paths
from mapping_robustness import alt_mapping_path, load_mapping_table, model_names
from utils import ensure_dir, get_connection, source_arg_parser

EXACT_TOLERANCE = 1e-3
GATE_MIN_EXACT = 0.999
N_LARGEST = 50


def weighted_quantile(values: np.ndarray, weights: np.ndarray, q: float) -> float:
    order = np.argsort(values)
    v, w = values[order], weights[order]
    cum = np.cumsum(w) / w.sum()
    return float(v[np.searchsorted(cum, q)])


def summarize(label: str, d: np.ndarray, w: np.ndarray) -> dict:
    keep = w > 0
    changed = d >= EXACT_TOLERANCE
    return {
        "model": label,
        "n_categories": len(d),
        "share_unchanged": float((~changed).mean()),
        "mean": float(d.mean()),
        "mean_if_changed": float(d[changed].mean()) if changed.any() else float("nan"),
        "median": float(np.median(d)),
        "p90": float(np.quantile(d, 0.9)),
        "p99": float(np.quantile(d, 0.99)),
        "max": float(d.max()),
        "share_unchanged_venue_weighted": float(np.average(~changed[keep], weights=w[keep])),
        "mean_venue_weighted": float(np.average(d[keep], weights=w[keep])),
        "median_venue_weighted": weighted_quantile(d[keep], w[keep], 0.5),
        "p90_venue_weighted": weighted_quantile(d[keep], w[keep], 0.9),
    }


def main() -> None:
    parser = source_arg_parser(__doc__)
    parser.add_argument("--allow-baseline-mismatch", action="store_true",
                        help="continue even if the baseline re-run does not reproduce the released table")
    args = parser.parse_args()
    paths = get_paths(args.source)
    proc = paths["processed_dir"]
    ensure_dir(FILES_DIR)

    released = load_mapping_table(paths["mapping"])
    categories = released["category"].astype(str)
    released = released.set_index("category").loc[categories]
    counts = get_connection().execute(f"""
        SELECT category, COUNT(DISTINCT gmap_id) AS n_venues
        FROM read_parquet('{proc / "02_poi_categories_long.parquet"}') GROUP BY category
    """).df().set_index("category")["n_venues"]
    weights = counts.reindex(categories).fillna(0).to_numpy(float)

    mappings = {}
    for name in model_names():
        m = pd.read_parquet(alt_mapping_path(proc, name))
        mappings[name] = m.set_index("category").loc[categories].reset_index()
    base = mappings[BASELINE_MODEL]
    base_v = base[SCENE_COLUMNS].to_numpy(float)

    # Gate: does the baseline re-run reproduce the released table?
    if args.source == "real":
        exact = float((np.abs(base_v - released.to_numpy(float)).max(axis=1) < EXACT_TOLERANCE).mean())
        print(f"Baseline replication: {exact:.4f} of categories reproduce the released vector exactly")
        if exact < GATE_MIN_EXACT and not args.allow_baseline_mismatch:
            print("GATE FAILED: baseline re-run does not reproduce the released mapping table.")
            sys.exit(1)
    else:
        print("Baseline replication gate skipped (toy mapping is synthetic, not Yelp-derived).")

    frames, summaries = [], []
    for name in model_names()[1:]:
        d = np.linalg.norm(mappings[name][SCENE_COLUMNS].to_numpy(float) - base_v, axis=1)
        frames.append(pd.DataFrame({
            "category": categories.to_numpy(), "n_venues": weights, "model": name, "distance": d,
            "baseline_leaf": base["yelp_leaf"].to_numpy(), "model_leaf": mappings[name]["yelp_leaf"].to_numpy(),
        }))
        summaries.append(summarize(name, d, weights))

    dist = pd.concat(frames, ignore_index=True)
    summary = pd.DataFrame(summaries)
    dist.to_csv(FILES_DIR / f"12_category_distances_{args.source}.csv", index=False)
    summary.to_csv(FILES_DIR / f"12_distance_summary_{args.source}.csv", index=False)

    # Categories whose assignment matters most: distance x venues, wide by model.
    wide = dist.pivot(index="category", columns="model", values="distance")
    leaves = dist.pivot(index="category", columns="model", values="model_leaf")
    largest = pd.DataFrame({
        "n_venues": pd.Series(weights, index=categories.to_numpy()),
        "baseline_leaf": pd.Series(base["yelp_leaf"].to_numpy(), index=categories.to_numpy()),
        "mean_distance": wide.mean(axis=1), "max_distance": wide.max(axis=1),
    }).loc[wide.index]
    largest["venue_weighted_distance"] = largest["n_venues"] * largest["mean_distance"]
    largest = largest.join(wide.add_suffix(" | distance")).join(leaves.add_suffix(" | leaf"))
    largest.nlargest(N_LARGEST, "venue_weighted_distance").to_csv(FILES_DIR / f"12_largest_distances_{args.source}.csv")

    with pd.option_context("display.width", 220, "display.max_columns", 20, "display.float_format", "{:.2f}".format):
        print(summary[["model", "share_unchanged", "mean", "mean_if_changed", "p90", "mean_venue_weighted",
                       "share_unchanged_venue_weighted"]].to_string(index=False))


if __name__ == "__main__":
    main()
