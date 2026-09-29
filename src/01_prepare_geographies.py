"""Assign H3 cells (resolutions 6/7/8) to every POI, and validate that the
administrative geography columns (zipcode/tract/county/state/CBSA) that ship
with the source POI table are present and non-degenerate. The real source has
Connecticut tract GEOIDs but missing state and county codes for those POIs;
recover those codes from the tract's state and county-equivalent prefixes.

H3 is computed entirely in DuckDB via the community `h3` extension:
finest resolution (8) is assigned directly from lat/lon with
``h3_latlng_to_cell_string``, and the coarser resolutions (7, 6) are derived
as parents of the r8 cell via ``h3_cell_to_parent`` rather than recomputed
independently, per the outline's "H3 as canonical geography" plan.

Input:  <pois> (parquet)
Output: <processed_dir>/01_pois_with_geographies.parquet
"""

from __future__ import annotations

from config import get_paths
from utils import ensure_dir, get_connection, source_arg_parser


def main() -> None:
    args = source_arg_parser(__doc__).parse_args()
    paths = get_paths(args.source)
    out_dir = ensure_dir(paths["processed_dir"])
    out_path = out_dir / "01_pois_with_geographies.parquet"

    con = get_connection()
    con.execute(f"""
        CREATE TABLE pois_with_geo AS
        SELECT
            * REPLACE (
                CASE WHEN state_code IS NULL
                           AND regexp_full_match(tract, '09[0-9]{{9}}')
                     THEN 9 ELSE state_code END AS state_code,
                CASE WHEN state_name IS NULL
                           AND state_code IS NULL
                           AND regexp_full_match(tract, '09[0-9]{{9}}')
                     THEN 'Connecticut' ELSE state_name END AS state_name,
                CASE WHEN county_code IS NULL
                           AND (state_code IS NULL OR state_code = 9)
                           AND regexp_full_match(tract, '09[0-9]{{9}}')
                     THEN left(tract, 5) ELSE county_code END AS county_code
            ),
            h3_latlng_to_cell_string(latitude, longitude, 8) AS h3_r8,
            h3_cell_to_parent(h3_latlng_to_cell_string(latitude, longitude, 8), 7) AS h3_r7,
            h3_cell_to_parent(h3_latlng_to_cell_string(latitude, longitude, 8), 6) AS h3_r6
        FROM read_parquet('{paths["pois"]}')
        WHERE latitude IS NOT NULL AND longitude IS NOT NULL
    """)

    total = con.execute("SELECT COUNT(*) FROM pois_with_geo").fetchone()[0]
    dropped = con.execute(f"SELECT COUNT(*) FROM read_parquet('{paths['pois']}')").fetchone()[0] - total
    print(f"[{args.source}] {total:,} POIs assigned H3 cells ({dropped:,} dropped for missing coordinates)")

    ct_repaired = con.execute(f"""
        SELECT COUNT(*) FROM read_parquet('{paths['pois']}')
        WHERE state_code IS NULL AND regexp_full_match(tract, '09[0-9]{{9}}')
    """).fetchone()[0]
    print(f"  Connecticut POIs with state/county inferred from tract: {ct_repaired:,}")

    for col in ["h3_r6", "h3_r7", "h3_r8", "zipcode", "tract", "county_code", "state_code", "cbsa_code"]:
        n_null = con.execute(f'SELECT COUNT(*) FROM pois_with_geo WHERE "{col}" IS NULL').fetchone()[0]
        n_distinct = con.execute(f'SELECT COUNT(DISTINCT "{col}") FROM pois_with_geo').fetchone()[0]
        print(f"  {col:<12s} distinct={n_distinct:>8,}  null={n_null:>8,}")

    con.execute(f"COPY pois_with_geo TO '{out_path}' (FORMAT PARQUET)")
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()
