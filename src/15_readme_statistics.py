"""Headline statistics quoted in the README (spread of scores, venue filter, year-to-year change), written to
results/files/15_readme_statistics_<source>.csv so each number can be traced.

Uses the released ZCTA panel (`urban_scenes_zcta.parquet`). The Spearman correlations of venue counts with
population (README, Coverage) need ACS population tables and are computed in notebooks/01_geographic_coverage.ipynb.

Usage: python 15_readme_statistics.py --source real
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from config import FILES_DIR, REAL_PROCESSED_DIR, SCENE_COLUMNS, get_paths
from utils import ensure_dir, source_arg_parser

MIN_VENUES = 50
SEED = 0
N_PAIRS = 200_000


def main() -> None:
    args = source_arg_parser(__doc__).parse_args()
    # only the released ZCTA panel is needed, so the real raw inputs are not required
    processed_dir = REAL_PROCESSED_DIR if args.source == "real" else get_paths(args.source)["processed_dir"]
    df = pd.read_parquet(processed_dir / "urban_scenes_zcta.parquet")
    big = df[df.n_venues >= MIN_VENUES]
    stats: dict[str, float] = {
        "zcta_years": len(df),
        "median_n_venues": df.n_venues.median(),
        f"share_zcta_years_ge{MIN_VENUES}": len(big) / len(df),
        "score_p2.5": np.percentile(big[SCENE_COLUMNS].to_numpy(), 2.5),
        "score_p97.5": np.percentile(big[SCENE_COLUMNS].to_numpy(), 97.5),
        "dim_sd_mean": big[SCENE_COLUMNS].std().mean(),
        "dim_sd_min": big[SCENE_COLUMNS].std().min(),
        "dim_sd_max": big[SCENE_COLUMNS].std().max(),
    }
    wide = df.set_index(["geo_id", "year"])
    changes = []
    for year in sorted(df.year.unique())[:-1]:
        a, b = wide.xs(year, level="year"), wide.xs(year + 1, level="year")
        idx = a.index.intersection(b.index)
        keep = (a.loc[idx, "n_venues"] >= MIN_VENUES).to_numpy() & (b.loc[idx, "n_venues"] >= MIN_VENUES).to_numpy()
        idx = idx[keep]
        changes.append(np.linalg.norm(a.loc[idx, SCENE_COLUMNS].to_numpy() - b.loc[idx, SCENE_COLUMNS].to_numpy(), axis=1))
    stats["median_year_to_year_change_ge50"] = float(np.median(np.concatenate(changes)))
    last = wide.xs(df.year.max() - 2, level="year")  # a year with full coverage (2019 for 2015-2021)
    m = last[last.n_venues >= MIN_VENUES][SCENE_COLUMNS].to_numpy()
    rng = np.random.default_rng(SEED)
    i, j = rng.integers(0, len(m), N_PAIRS), rng.integers(0, len(m), N_PAIRS)
    ok = i != j
    stats["median_between_area_distance_ge50"] = float(np.median(np.linalg.norm(m[i[ok]] - m[j[ok]], axis=1)))
    out = ensure_dir(FILES_DIR) / f"15_readme_statistics_{args.source}.csv"
    pd.Series(stats, name="value").round(4).rename_axis("statistic").to_csv(out, float_format="%.10g")
    print(pd.Series(stats).round(4))


if __name__ == "__main__":
    main()
