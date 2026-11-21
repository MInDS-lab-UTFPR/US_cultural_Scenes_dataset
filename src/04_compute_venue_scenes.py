"""Compute venue-level scene vectors (mean over each venue's mapped
categories, per the README Method, step 3: s^v_d = mean_c(seed_c,d)) and venue
lifecycle (first/last review year, used downstream as an opening/closing
proxy: a venue counts as active in year Y iff first_review_year <= Y <=
last_review_year).

For the real corpus, `gplaces_pois.parquet` already ships upstream-computed
scene scores per venue (documented as the same category-averaging method).
This script recomputes them from the category-level mapping (02+03) and
reports agreement with the upstream columns. The agreement is NOT an identity
(mean Pearson r ~ 0.88, per-dimension r ~ 0.78-0.93), so it must not be read
as verification of pipeline correctness. `04b_diagnose_upstream_agreement.py`
localizes the gap: single-category venues match exactly (r ~ 1.000, MAE ~ 0),
so the category mapping is identical; all disagreement is in multi-category
venues (mean r ~ 0.75), where upstream is not the mean, median, min, max,
first or last of the listed categories' scores, and for 3-7% of 2-category
venue-dimension values it equals neither listed category nor their mean. The
upstream aggregation rule / category list is therefore still unexplained.

Input:  <processed_dir>/01_pois_with_geographies.parquet
        <processed_dir>/03_poi_category_scenes.parquet
        <reviews> (DuckDB database with table `reviews(gmap_id, review_time, ...)`)
Output: <processed_dir>/04_venue_scenes.parquet
        results/files/04_recompute_agreement_<source>.csv (real only; skipped for toy)
"""

from __future__ import annotations

from config import FILES_DIR, SCENE_COLUMNS, get_paths
from utils import ensure_dir, get_connection, quote_col, source_arg_parser


def main() -> None:
    args = source_arg_parser(__doc__).parse_args()
    paths = get_paths(args.source)
    out_dir = ensure_dir(paths["processed_dir"])
    geo_path = out_dir / "01_pois_with_geographies.parquet"
    cat_scenes_path = out_dir / "03_poi_category_scenes.parquet"
    out_path = out_dir / "04_venue_scenes.parquet"

    avg_cols_sql = ", ".join(f"AVG({quote_col(c)}) AS {quote_col(c)}" for c in SCENE_COLUMNS)
    recomputed_cols = ", ".join(f"v.{quote_col(c)}" for c in SCENE_COLUMNS)
    magnitude_sql = "sqrt(" + " + ".join(f"pow(v.{quote_col(c)}, 2)" for c in SCENE_COLUMNS) + ")"

    con = get_connection()
    con.execute(f"ATTACH '{paths['reviews']}' AS revdb (READ_ONLY)")

    con.execute(f"""
        CREATE TABLE venue_scene_vectors AS
        SELECT gmap_id, {avg_cols_sql}, COUNT(DISTINCT category) AS n_categories
        FROM read_parquet('{cat_scenes_path}')
        GROUP BY gmap_id
    """)

    con.execute("""
        CREATE TABLE venue_lifecycle AS
        SELECT
            gmap_id,
            MIN(EXTRACT(YEAR FROM review_time)) AS first_review_year,
            MAX(EXTRACT(YEAR FROM review_time)) AS last_review_year,
            COUNT(*) AS n_reviews
        FROM revdb.reviews
        GROUP BY gmap_id
    """)

    con.execute(f"""
        CREATE TABLE venue_scenes AS
        SELECT
            g.gmap_id, g.h3_r6, g.h3_r7, g.h3_r8,
            g.zipcode, g.tract, g.county_code, g.state_code, g.cbsa_code,
            v.n_categories, {recomputed_cols},
            {magnitude_sql} AS scene_magnitude,
            l.first_review_year, l.last_review_year, l.n_reviews
        FROM (SELECT gmap_id, h3_r6, h3_r7, h3_r8, zipcode, tract, county_code,
                     state_code, cbsa_code FROM read_parquet('{geo_path}')) g
        JOIN venue_scene_vectors v ON g.gmap_id = v.gmap_id
        LEFT JOIN venue_lifecycle l ON g.gmap_id = l.gmap_id
    """)

    total = con.execute(f"SELECT COUNT(*) FROM read_parquet('{geo_path}')").fetchone()[0]
    scored = con.execute("SELECT COUNT(*) FROM venue_scenes").fetchone()[0]
    with_lifecycle = con.execute(
        "SELECT COUNT(*) FROM venue_scenes WHERE first_review_year IS NOT NULL"
    ).fetchone()[0]

    print(f"[{args.source}] {scored:,} / {total:,} POIs have at least one scored category "
          f"({total - scored:,} dropped: no mapped category)")
    print(f"  {with_lifecycle:,} / {scored:,} scored venues have review-derived lifecycle data")

    # Validation: compare our recomputed venue scenes against the upstream
    # precomputed scene columns shipped in the real source parquet.
    upstream_cols = con.execute(f"""
        SELECT column_name FROM (DESCRIBE SELECT * FROM read_parquet('{geo_path}'))
    """).df()["column_name"].tolist()
    if all(c in upstream_cols for c in SCENE_COLUMNS):
        diffs = con.execute(f"""
            SELECT
                {", ".join(f"corr(v.{quote_col(c)}, g.{quote_col(c)}) AS corr_{c.replace('-', '_')}" for c in SCENE_COLUMNS)},
                {", ".join(f"AVG(ABS(v.{quote_col(c)} - g.{quote_col(c)})) AS mae_{c.replace('-', '_')}" for c in SCENE_COLUMNS)}
            FROM read_parquet('{geo_path}') g
            JOIN venue_scene_vectors v ON g.gmap_id = v.gmap_id
        """).df()
        ensure_dir(FILES_DIR)
        agreement_path = FILES_DIR / f"04_recompute_agreement_{args.source}.csv"
        diffs.to_csv(agreement_path, index=False)
        corr_cols = [c for c in diffs.columns if c.startswith("corr_")]
        print(f"  Recomputation vs. upstream scene columns: mean r = {diffs[corr_cols].values.mean():.4f} "
              f"across {len(SCENE_COLUMNS)} dimensions -> {agreement_path}")
    else:
        print("  (source has no upstream scene columns to compare against; skipping recompute-agreement check)")

    con.execute(f"COPY venue_scenes TO '{out_path}' (FORMAT PARQUET)")
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()
