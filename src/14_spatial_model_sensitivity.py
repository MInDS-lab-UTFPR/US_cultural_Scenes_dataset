"""How much do the scenes of spatial units change when the embedding model of the
Yelp -> Google hop is swapped, and how does that depend on the spatial resolution?

Step 12 measures the change per Google category. Here the category vectors of
each alternative model (step 11) are carried through the pipeline: venue vectors
are recomputed as the mean over the venue's categories, then averaged per unit
(H3 r6/r7/r8, ZCTA, census tract) over the venues active in one reference year,
exactly as steps 04-07 do for the released table. Each unit is then compared
between a model and the baseline (all-MiniLM-L6-v2, the released table) with

  distance      Euclidean distance of the 15-d unit vectors
  r_profile     Pearson r of the two profiles across the 15 dimensions
  r_deviation   the same r after subtracting the national mean profile, i.e. do the
                models agree on what makes the unit distinctive
  dominant_same both models single out the same most-elevated dimension
  venue_dist    mean over the unit's venues of the venue-level distance; the ratio
                distance / venue_dist shows how much of the venue-level change
                cancels when venues are averaged (1 = none cancels)

For the real corpus a gate first checks that the baseline reproduces the
released urban_scenes_* tables for the reference year (exit status 1 on failure
unless --allow-baseline-mismatch). Units are not restricted to the 50 states + D.C.

Input:  <processed_dir>/04_venue_scenes.parquet, 02_poi_categories_long.parquet,
        11_mapping_*.parquet, urban_scenes_{h3_r6,h3_r7,h3_r8,zcta,tract}.parquet
Output: <processed_dir>/14_unit_agreement_<level>.parquet (per unit and model)
        results/files/14_spatial_agreement_summary_<source>.csv
        results/files/14_spatial_agreement_by_size_<source>.csv
"""

from __future__ import annotations

import sys

import numpy as np
import pandas as pd

from config import BASELINE_MODEL, FILES_DIR, SCENE_COLUMNS, get_paths
from mapping_robustness import model_names
from spatial_sensitivity import (
    GEO_LEVELS,
    REFERENCE_YEAR,
    agreement,
    load_active_venues,
    load_venue_vectors,
    unit_vectors,
)
from utils import ensure_dir, get_connection, source_arg_parser

RELEASED_FILE = {"h3_r6": "urban_scenes_h3_r6", "h3_r7": "urban_scenes_h3_r7", "h3_r8": "urban_scenes_h3_r8",
                 "zipcode": "urban_scenes_zcta", "tract": "urban_scenes_tract"}
SIZE_BINS = [0, 1, 4, 9, 49, 199, np.inf]
SIZE_LABELS = ["1", "2-4", "5-9", "10-49", "50-199", "200+"]
GATE_TOLERANCE = 1e-6
THRESHOLD_R = 0.9  # a unit "keeps its character" when r_deviation >= this


def weighted_quantile(values: np.ndarray, weights: np.ndarray, q: float) -> float:
    order = np.argsort(values)
    v, w = values[order], weights[order]
    return float(v[np.searchsorted(np.cumsum(w) / w.sum(), q)])


def summarize(df: pd.DataFrame) -> dict:
    """Unit-level and venue-weighted summaries of one (level, model) block."""
    w = df["n_venues"].to_numpy(float)
    ok = df["r_deviation"].notna().to_numpy()
    d = df["distance"].to_numpy(float)
    return {
        "n_units": len(df),
        "n_venues": int(w.sum()),
        "distance_mean": d.mean(),
        "distance_median": float(np.median(d)),
        "distance_p90": float(np.quantile(d, 0.9)),
        "distance_mean_venue_weighted": float(np.average(d, weights=w)),
        "distance_median_venue_weighted": weighted_quantile(d, w, 0.5),
        "distance_p90_venue_weighted": weighted_quantile(d, w, 0.9),
        "share_unchanged": float((d < 1e-9).mean()),
        "r_profile_median": float(df["r_profile"].median()),
        "r_deviation_mean": float(df["r_deviation"].mean()),
        "r_deviation_median": float(df["r_deviation"].median()),
        "r_deviation_p10": float(df["r_deviation"].quantile(0.1)),
        "r_deviation_mean_venue_weighted": float(np.average(df["r_deviation"][ok], weights=w[ok])),
        "share_r_deviation_below_threshold": float((df["r_deviation"][ok] < THRESHOLD_R).mean()),
        "share_dominant_same": float(df["dominant_same"].mean()),
        "share_dominant_same_venue_weighted": float(np.average(df["dominant_same"], weights=w)),
        "venue_dist_mean": float(df["venue_dist"].mean()),
        "distance_over_venue_dist": float(df["distance"].sum() / df["venue_dist"].sum()),
    }


def main() -> None:
    parser = source_arg_parser(__doc__)
    parser.add_argument("--year", type=int, default=REFERENCE_YEAR, help="reference year of the active venues")
    parser.add_argument("--allow-baseline-mismatch", action="store_true",
                        help="continue even if the baseline does not reproduce the released unit tables")
    args = parser.parse_args()
    proc = get_paths(args.source)["processed_dir"]
    ensure_dir(FILES_DIR)

    con = get_connection()
    load_active_venues(con, proc, args.year)
    n_active = con.execute("SELECT COUNT(*) FROM active").fetchone()[0]
    print(f"[{args.source}] {n_active:,} venues active in {args.year}")
    tables = {m: load_venue_vectors(con, proc, m) for m in model_names()}
    base_table = tables[BASELINE_MODEL]

    summaries, by_size = [], []
    for geo_col, label in GEO_LEVELS.items():
        base = unit_vectors(con, geo_col, base_table).set_index("geo_id").sort_index()

        if args.source == "real":
            released = con.execute(f"""
                SELECT * FROM read_parquet('{proc / (RELEASED_FILE[geo_col] + ".parquet")}') WHERE year = {args.year}
            """).df().set_index("geo_id")
            common = base.index.intersection(released.index)
            gap = np.abs(base.loc[common, SCENE_COLUMNS].to_numpy() - released.loc[common, SCENE_COLUMNS].to_numpy()).max()
            print(f"  {label}: baseline vs released table: {len(common):,} / {len(released):,} released units found, "
                  f"max abs difference {gap:.2e}")
            if (gap > GATE_TOLERANCE or len(common) < len(released)) and not args.allow_baseline_mismatch:
                print("GATE FAILED: baseline does not reproduce the released unit table.")
                sys.exit(1)

        base_vec = base[SCENE_COLUMNS].to_numpy(float)
        national_mean = np.average(base_vec, axis=0, weights=base["n_venues"].to_numpy(float))
        frames = []
        for model in model_names()[1:]:
            alt = unit_vectors(con, geo_col, tables[model], base_table).set_index("geo_id").loc[base.index]
            metrics = agreement(base_vec, alt[SCENE_COLUMNS].to_numpy(float), national_mean)
            metrics.insert(0, "geo_id", base.index.to_numpy())
            metrics.insert(1, "model", model)
            metrics.insert(2, "n_venues", base["n_venues"].to_numpy())
            metrics["venue_dist"] = alt["venue_dist"].to_numpy()
            frames.append(metrics)
        units = pd.concat(frames, ignore_index=True)
        units.to_parquet(proc / f"14_unit_agreement_{geo_col}.parquet", index=False)

        for model, block in units.groupby("model", sort=False):
            summaries.append({"level": label, "model": model, **summarize(block)})
        units["size"] = pd.cut(units["n_venues"], SIZE_BINS, labels=SIZE_LABELS)
        for (model, size), block in units.groupby(["model", "size"], sort=False, observed=True):
            by_size.append({"level": label, "model": model, "venues_per_unit": size, **summarize(block)})
        print(f"  {label}: {base.shape[0]:,} units, {len(model_names()) - 1} models")

    levels = list(GEO_LEVELS.values())
    summary = pd.DataFrame(summaries)
    summary["level"] = pd.Categorical(summary["level"], levels)
    summary = summary.sort_values(["level", "model"]).reset_index(drop=True)
    size_table = pd.DataFrame(by_size)
    size_table["level"] = pd.Categorical(size_table["level"], levels)
    size_table = size_table.sort_values(["level", "model", "venues_per_unit"]).reset_index(drop=True)
    summary.to_csv(FILES_DIR / f"14_spatial_agreement_summary_{args.source}.csv", index=False)
    size_table.to_csv(FILES_DIR / f"14_spatial_agreement_by_size_{args.source}.csv", index=False)

    show = summary.groupby("level", observed=True)[
        ["distance_mean_venue_weighted", "r_deviation_mean_venue_weighted", "share_dominant_same_venue_weighted",
         "distance_over_venue_dist"]].mean()
    with pd.option_context("display.float_format", "{:.3f}".format, "display.width", 200):
        print("\nMean over the alternative models (venue-weighted by units' venue counts):")
        print(show)


if __name__ == "__main__":
    main()
