"""Aggregate venue-level scenes to H3 cell x year (resolutions 6, 7, 8).

Input:  <processed_dir>/04_venue_scenes.parquet, 02_poi_categories_long.parquet
Output: <processed_dir>/urban_scenes_h3_r{6,7,8}.parquet
"""

from __future__ import annotations

from config import H3_RESOLUTIONS, get_paths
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
    for res in H3_RESOLUTIONS:
        geo_col = f"h3_r{res}"
        table = f"urban_scenes_h3_r{res}"
        aggregate_by_geo(con, venue_scenes_path, poi_categories_path, geo_col, table)

        # Retain geographies in the 50 states and D.C.; venues sharing one
        # of those geographies remain included even if their state is missing.
        restrict_to_states_and_dc(con, table, geo_col, source_geographies_path)

        n_rows = con.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        n_cells = con.execute(f"SELECT COUNT(DISTINCT geo_id) FROM {table}").fetchone()[0]
        print(f"[{args.source}] H3 r{res}: {n_rows:,} geo x year rows across {n_cells:,} distinct cells")

        out_path = out_dir / f"{table}.parquet"
        con.execute(f"COPY {table} TO '{out_path}' (FORMAT PARQUET)")
        print(f"  Wrote {out_path}")


if __name__ == "__main__":
    main()
