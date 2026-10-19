"""Aggregate venue-level scenes to ZCTA (ZIP Code Tabulation Area) x year.

Input:  <processed_dir>/04_venue_scenes.parquet, 02_poi_categories_long.parquet
Output: <processed_dir>/urban_scenes_zcta.parquet
"""

from __future__ import annotations

from config import get_paths
from utils import (
    aggregate_by_geo,
    ensure_dir,
    get_connection,
    restrict_to_states_and_dc,
    source_arg_parser,
)


def main() -> None:
    args = source_arg_parser(__doc__).parse_args()
    paths = get_paths(args.source)
    out_dir = ensure_dir(paths["processed_dir"])
    venue_scenes_path = out_dir / "04_venue_scenes.parquet"
    poi_categories_path = out_dir / "02_poi_categories_long.parquet"
    source_geographies_path = out_dir / "01_pois_with_geographies.parquet"

    con = get_connection()
    table = "urban_scenes_zcta"
    aggregate_by_geo(con, venue_scenes_path, poi_categories_path, "zipcode", table)
    restrict_to_states_and_dc(con, table, "zipcode", source_geographies_path)

    n_rows = con.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
    n_cells = con.execute(f"SELECT COUNT(DISTINCT geo_id) FROM {table}").fetchone()[0]
    print(f"[{args.source}] ZCTA: {n_rows:,} geo x year rows across {n_cells:,} distinct ZCTAs")

    out_path = out_dir / f"{table}.parquet"
    con.execute(f"COPY {table} TO '{out_path}' (FORMAT PARQUET)")
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()
