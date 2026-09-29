"""Year-to-year temporal stability of geo-level scene vectors (Technical
Validation 5.5): for each geo cell present in consecutive years Y and Y+1,
compute the cosine similarity between its scene vectors in those two years.
Reports the distribution of that year-to-year persistence for cells present
in both years, alongside the median number of contributing venues (the
smaller count in each pair) to show the sample size behind each comparison.

This captures both (a) the underlying assumption's impact -- the
first/last-review lifecycle proxy is what makes a cell's venue set change
from one year to the next -- and (b) genuine turnover in the built
environment.

Input:  <processed_dir>/urban_scenes_h3_r7.parquet, urban_scenes_zcta.parquet
Output: results/files/10_temporal_stability_<geo>_<source>.csv
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from config import FILES_DIR, SCENE_COLUMNS, YEAR_RANGE, get_paths
from utils import ensure_dir, source_arg_parser


def year_over_year_persistence(df: pd.DataFrame) -> pd.DataFrame:
    by_year = {y: g.set_index("geo_id") for y, g in df.groupby("year")}

    records = []
    for y in YEAR_RANGE[:-1]:
        y_next = y + 1
        if y not in by_year or y_next not in by_year:
            continue
        common = by_year[y].index.intersection(by_year[y_next].index)
        if common.empty:
            continue
        first = by_year[y].loc[common]
        second = by_year[y_next].loc[common]
        v1 = first[SCENE_COLUMNS].to_numpy(dtype=float)
        v2 = second[SCENE_COLUMNS].to_numpy(dtype=float)
        norms = np.linalg.norm(v1, axis=1) * np.linalg.norm(v2, axis=1)
        cosine = np.divide(np.sum(v1 * v2, axis=1), norms,
                           out=np.full(len(common), np.nan), where=norms > 0)
        records.append(pd.DataFrame({
            "year": y,
            "year_next": y_next,
            "cosine": cosine,
            "l2_distance": np.linalg.norm(v1 - v2, axis=1),
            "n_venues": np.minimum(first["n_venues"].to_numpy(), second["n_venues"].to_numpy()),
        }))

    columns = ["year", "year_next", "median_cosine", "median_l2", "p90_l2",
               "median_n_venues", "n_cells"]
    if not records:
        return pd.DataFrame(columns=columns)
    pair_df = pd.concat(records, ignore_index=True)
    # As in 09_validate_spatial_stability.py: cosine similarity saturates
    # near 1.0 here too (scene vectors share a dominant baseline direction),
    # so L2 distance between consecutive years is reported as the more
    # informative persistence/change metric.
    return (
        pair_df.groupby(["year", "year_next"])
        .agg(
            median_cosine=("cosine", "median"),
            median_l2=("l2_distance", "median"),
            p90_l2=("l2_distance", lambda s: s.quantile(0.90)),
            median_n_venues=("n_venues", "median"),
            n_cells=("cosine", "count"),
        )
        .reset_index()
    )


def main() -> None:
    args = source_arg_parser(__doc__).parse_args()
    paths = get_paths(args.source)
    out_dir = paths["processed_dir"]
    ensure_dir(FILES_DIR)

    for table, label in [("urban_scenes_h3_r7", "h3_r7"), ("urban_scenes_zcta", "zcta")]:
        path = out_dir / f"{table}.parquet"
        if not path.exists():
            print(f"[{args.source}] {path} not found, skipping {label}")
            continue
        df = pd.read_parquet(path)
        summary = year_over_year_persistence(df)
        out_path = FILES_DIR / f"10_temporal_stability_{label}_{args.source}.csv"
        summary.to_csv(out_path, index=False)
        if summary.empty:
            print(f"[{args.source}] {label}: no consecutive-year overlap found (too few years/cells in this sample)")
        else:
            print(f"[{args.source}] {label}: median cosine = {summary['median_cosine'].median():.4f}, "
                  f"median L2 change = {summary['median_l2'].median():.4f} "
                  f"(across {len(summary)} year pairs) -> {out_path}")


if __name__ == "__main__":
    main()
