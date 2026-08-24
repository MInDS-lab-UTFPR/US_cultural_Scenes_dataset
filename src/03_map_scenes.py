"""Join each (venue, category) pair to its 15-dimensional scene score, using
the category-to-scene seed mapping table (`google_places_categories_scenes_dimensions.csv`
for the real corpus; a synthetic equivalent for the toy sample).

That mapping table is itself the output of the cross-platform SBERT transfer
pipeline (scenes seed -> Yelp -> Google Places, `all-MiniLM-L6-v2`) described
in Gubert et al. 2025 and reused from `silvaSilver2024EPB` — it is not
recomputed here. This script documents and validates coverage of that
existing mapping against the categories actually observed in the corpus; any
category with no match is reported (not silently dropped) so it can be
routed through the SBERT transfer pipeline in a follow-up.

Input:  <processed_dir>/02_poi_categories_long.parquet, <mapping> (csv)
Output: <processed_dir>/03_poi_category_scenes.parquet (gmap_id, category, 15 scene cols)
        results/files/03_mapping_coverage_<source>.csv
"""

from __future__ import annotations

from config import FILES_DIR, SCENE_COLUMNS, get_paths
from utils import ensure_dir, get_connection, quote_col, scene_columns_sql, source_arg_parser


def main() -> None:
    args = source_arg_parser(__doc__).parse_args()
    paths = get_paths(args.source)
    out_dir = ensure_dir(paths["processed_dir"])
    in_path = out_dir / "02_poi_categories_long.parquet"
    out_path = out_dir / "03_poi_category_scenes.parquet"
    ensure_dir(FILES_DIR)
    coverage_path = FILES_DIR / f"03_mapping_coverage_{args.source}.csv"

    scene_cols_sql = scene_columns_sql("m.")

    con = get_connection()
    con.execute(f"""
        CREATE TABLE poi_category_scenes AS
        SELECT c.gmap_id, c.category, {scene_cols_sql}
        FROM read_parquet('{in_path}') c
        JOIN read_csv_auto('{paths["mapping"]}') m ON c.category = m.category
    """)

    n_pairs_in = con.execute(f"SELECT COUNT(*) FROM read_parquet('{in_path}')").fetchone()[0]
    n_pairs_out = con.execute("SELECT COUNT(*) FROM poi_category_scenes").fetchone()[0]
    n_cats_in = con.execute(f"SELECT COUNT(DISTINCT category) FROM read_parquet('{in_path}')").fetchone()[0]
    n_cats_matched = con.execute("SELECT COUNT(DISTINCT category) FROM poi_category_scenes").fetchone()[0]

    print(f"[{args.source}] {n_cats_matched:,} / {n_cats_in:,} distinct categories matched the scene mapping table")
    print(f"  {n_pairs_out:,} / {n_pairs_in:,} (venue, category) pairs retained a scene score "
          f"({n_pairs_in - n_pairs_out:,} dropped for unmapped categories)")

    unmatched = con.execute(f"""
        SELECT DISTINCT c.category, COUNT(*) OVER (PARTITION BY c.category) AS n_venues
        FROM read_parquet('{in_path}') c
        LEFT JOIN read_csv_auto('{paths["mapping"]}') m ON c.category = m.category
        WHERE m.category IS NULL
        ORDER BY n_venues DESC
    """).df()
    unmatched.to_csv(coverage_path, index=False)
    print(f"  {len(unmatched):,} unmatched categories written to {coverage_path}")

    con.execute(f"COPY poi_category_scenes TO '{out_path}' (FORMAT PARQUET)")
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()
