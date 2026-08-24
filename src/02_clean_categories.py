"""Explode the pipe-separated `categories` field into one row per
(gmap_id, category), trim whitespace, and drop generic Google Places tags
that carry no scene-relevant information (point_of_interest, establishment).

Input:  <processed_dir>/01_pois_with_geographies.parquet
Output: <processed_dir>/02_poi_categories_long.parquet  (gmap_id, category)
"""

from __future__ import annotations

from config import GENERIC_CATEGORY_TAGS, get_paths
from utils import ensure_dir, get_connection, source_arg_parser


def main() -> None:
    args = source_arg_parser(__doc__).parse_args()
    paths = get_paths(args.source)
    out_dir = ensure_dir(paths["processed_dir"])
    in_path = out_dir / "01_pois_with_geographies.parquet"
    out_path = out_dir / "02_poi_categories_long.parquet"

    generic_list = ", ".join(f"'{tag}'" for tag in sorted(GENERIC_CATEGORY_TAGS))

    con = get_connection()
    con.execute(f"""
        CREATE TABLE poi_categories_long AS
        SELECT
            gmap_id,
            trim(category_name) AS category
        FROM (
            SELECT gmap_id, UNNEST(string_split(categories, '|')) AS category_name
            FROM read_parquet('{in_path}')
            WHERE categories IS NOT NULL AND categories != ''
        )
        WHERE trim(category_name) != ''
          AND lower(trim(category_name)) NOT IN ({generic_list})
    """)

    n_pairs = con.execute("SELECT COUNT(*) FROM poi_categories_long").fetchone()[0]
    n_pois_total = con.execute(f"SELECT COUNT(*) FROM read_parquet('{in_path}')").fetchone()[0]
    n_pois_with_cat = con.execute("SELECT COUNT(DISTINCT gmap_id) FROM poi_categories_long").fetchone()[0]
    n_distinct_cats = con.execute("SELECT COUNT(DISTINCT category) FROM poi_categories_long").fetchone()[0]

    print(f"[{args.source}] {n_pairs:,} (venue, category) pairs across {n_distinct_cats:,} distinct categories")
    print(f"  {n_pois_with_cat:,} / {n_pois_total:,} POIs retain at least one non-generic category "
          f"({n_pois_total - n_pois_with_cat:,} left with none, e.g. generic-tag-only venues)")

    con.execute(f"COPY poi_categories_long TO '{out_path}' (FORMAT PARQUET)")
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()
