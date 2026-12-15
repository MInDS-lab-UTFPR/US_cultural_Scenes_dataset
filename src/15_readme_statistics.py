"""Headline statistics quoted in the README (spread of scores, venue filter, year-to-year change), written to
results/files/15_readme_statistics_<source>.csv so each number can be traced.

Uses the released ZCTA panel (`urban_scenes_zcta.parquet`) and, when present, the mapping table, the step-14 ZCTA
agreement file and the venue tables. Also writes 15_venue_attrition_<source>.csv (venues from source to active per year).
The Spearman correlations of venue counts with population (README, Coverage) need NHGIS population tables and are
computed in notebooks/01_geographic_coverage.ipynb.

Usage: python 15_readme_statistics.py --source real
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from config import BASELINE_MODEL, FILES_DIR, REAL_PROCESSED_DIR, SCENE_COLUMNS, YEAR_RANGE, get_paths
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
    stats.update(zcta_years_by_year_min=int(df.groupby("year").size().min()), zcta_years_by_year_max=int(df.groupby("year").size().max()))
    mapping_file = processed_dir / f"11_mapping_{BASELINE_MODEL}.parquet"
    if mapping_file.exists():
        stats["share_codes_equal_3_in_mapping"] = float((pd.read_parquet(mapping_file)[SCENE_COLUMNS] == 3).to_numpy().mean())
    agreement_file = processed_dir / "14_unit_agreement_zipcode.parquet"
    if agreement_file.exists():  # embedding-model sensitivity, ZCTAs with >= 50 venues in the step-14 reference year
        agr = pd.read_parquet(agreement_file)
        per_model = agr[agr.n_venues >= MIN_VENUES].groupby("model").agg(d=("distance", "median"), r=("r_deviation", "median"))
        stats.update(model_change_median_distance_min=per_model.d.min(), model_change_median_distance_max=per_model.d.max(),
                     model_change_median_r_deviation_min=per_model.r.min(), model_change_median_r_deviation_max=per_model.r.max())
    venues_file = processed_dir / "04_venue_scenes.parquet"
    pois_file = processed_dir / "01_pois_with_geographies.parquet"
    if venues_file.exists() and pois_file.exists():
        v = pd.read_parquet(venues_file, columns=["state_code", "first_review_year", "last_review_year"])
        attr = {"source_venues": len(pd.read_parquet(pois_file, columns=["gmap_id"])), "with_scene_vector_and_review_years": len(v),
                "with_state_code": int(v.state_code.notna().sum())}
        s = v[v.state_code.notna()]
        for y in YEAR_RANGE:
            attr[f"active_{y}_with_state_code"] = int(((s.first_review_year <= y) & (s.last_review_year >= y)).sum())
        r6_file = processed_dir / "urban_scenes_h3_r6.parquet"  # venues located in a released H3 r6 geography
        if r6_file.exists():
            cells = set(pd.read_parquet(r6_file, columns=["geo_id"]).geo_id)
            vh = pd.read_parquet(venues_file, columns=["h3_r6"])
            attr["in_release_geographies"] = int(vh.h3_r6.isin(cells).sum())
        pd.Series(attr, name="venues").rename_axis("stage").to_csv(ensure_dir(FILES_DIR) / f"15_venue_attrition_{args.source}.csv")
    out = ensure_dir(FILES_DIR) / f"15_readme_statistics_{args.source}.csv"
    pd.Series(stats, name="value").round(4).rename_axis("statistic").to_csv(out, float_format="%.10g")
    print(pd.Series(stats).round(4))


if __name__ == "__main__":
    main()
