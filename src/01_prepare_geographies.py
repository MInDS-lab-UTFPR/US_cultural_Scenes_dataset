"""Assign administrative geography and H3 cells to every POI.

Two geography modes (``--geography``):

``tiger`` (default for ``--source real``)
    Point-in-polygon join of each POI's latitude/longitude against 2025
    TIGER/Line ZCTA, tract, county-equivalent, CBSA and state boundaries (see
    ``geography.py``; layers are downloaded once and cached). Any geography
    columns already in the source file are replaced, and their agreement with
    the TIGER-derived values is written to
    ``results/files/01_geography_agreement_<source>.csv``.

``upstream`` (default for ``--source toy``)
    Trust the zipcode/tract/county/state/CBSA columns that ship with the
    source file (the toy sample has synthetic coordinates, so a spatial join
    would be meaningless). Connecticut tract GEOIDs with missing state/county
    codes are repaired from the tract prefix.

In both modes H3 is computed in DuckDB via the community `h3` extension:
resolution 8 directly from lat/lon (``h3_latlng_to_cell_string``), and
resolutions 7 and 6 as parents of the r8 cell (``h3_cell_to_parent``).
Output geography is then validated (formats, null rates) and the script fails
on violations in ``tiger`` mode.

Input:  <pois> (parquet with gmap_id, latitude, longitude, categories, ...)
Output: <processed_dir>/01_pois_with_geographies.parquet
        results/files/01_geography_agreement_<source>.csv  (tiger mode)
"""

from __future__ import annotations

import pandas as pd

from config import FILES_DIR, get_paths
from geography import GEO_COLUMNS, assign_geography
from utils import ensure_dir, get_connection, quote_col, source_arg_parser

MAX_NULL_RATE = {"tract": 0.02, "state_code": 0.02, "county_code": 0.02}
FORMATS = {
    "zipcode": "[0-9]{5}",
    "tract": "[0-9]{11}",
    "county_code": "[0-9]{5}",
    "cbsa_code": "[0-9]{5}",
}


def _ct_repair_select() -> str:
    return """
        SELECT
            * REPLACE (
                CASE WHEN state_code IS NULL
                           AND regexp_full_match(tract, '09[0-9]{9}')
                     THEN 9 ELSE state_code END AS state_code,
                CASE WHEN state_name IS NULL
                           AND state_code IS NULL
                           AND regexp_full_match(tract, '09[0-9]{9}')
                     THEN 'Connecticut' ELSE state_name END AS state_name,
                CASE WHEN county_code IS NULL
                           AND (state_code IS NULL OR state_code = 9)
                           AND regexp_full_match(tract, '09[0-9]{9}')
                     THEN left(tract, 5) ELSE county_code END AS county_code
            )
        FROM base"""


def validate(con, mode: str) -> None:
    n = con.execute("SELECT count(*) FROM pois_with_geo").fetchone()[0]
    problems = []
    print(f"  {'column':<12s} {'distinct':>10s} {'null':>10s} {'null%':>7s} {'bad_format':>11s}")
    for col in ["h3_r6", "h3_r7", "h3_r8", *GEO_COLUMNS]:
        c = quote_col(col)
        n_null, n_dist = con.execute(
            f"SELECT count(*) FILTER (WHERE {c} IS NULL), count(DISTINCT {c}) FROM pois_with_geo"
        ).fetchone()
        bad = 0
        if col in FORMATS:
            bad = con.execute(
                f"SELECT count(*) FROM pois_with_geo WHERE {c} IS NOT NULL "
                f"AND NOT regexp_full_match({c}, '{FORMATS[col]}')"
            ).fetchone()[0]
        print(f"  {col:<12s} {n_dist:>10,} {n_null:>10,} {100 * n_null / n:>6.2f}% {bad:>11,}")
        if col.startswith("h3_") and n_null:
            problems.append(f"{col}: {n_null} null H3 cells")
        if bad:
            problems.append(f"{col}: {bad:,} values not matching {FORMATS[col]}")
        if col in MAX_NULL_RATE and n_null / n > MAX_NULL_RATE[col]:
            problems.append(f"{col}: null rate {n_null / n:.2%} > {MAX_NULL_RATE[col]:.0%}")
    if problems:
        msg = "Geography validation: " + "; ".join(problems)
        if mode == "tiger":
            raise SystemExit(msg)
        print("  WARNING (upstream mode, not fatal): " + msg)


def write_agreement(con, source: str, upstream_cols: list[str]) -> None:
    rows = []
    for col in ["zipcode", "tract", "county_code", "state_code", "cbsa_code"]:
        if col not in upstream_cols:
            continue
        c = quote_col(col)
        r = con.execute(
            f"SELECT count(*) FILTER (WHERE u.{c} IS NOT NULL AND g.{c} IS NOT NULL), "
            f"avg((u.{c} = g.{c})::int) FILTER (WHERE u.{c} IS NOT NULL AND g.{c} IS NOT NULL), "
            f"count(*) FILTER (WHERE u.{c} IS NULL AND g.{c} IS NOT NULL), "
            f"count(*) FILTER (WHERE u.{c} IS NOT NULL AND g.{c} IS NULL) "
            f"FROM base u JOIN geo_assigned g USING (gmap_id)"
        ).fetchone()
        rows.append(dict(column=col, n_both_present=r[0], agreement=r[1],
                         n_only_tiger=r[2], n_only_upstream=r[3]))
    # upstream county_code vs the county prefix of upstream's own tract
    if {"county_code", "tract"} <= set(upstream_cols):
        r = con.execute(
            "SELECT count(*), avg((county_code = left(tract, 5))::int) FROM base "
            "WHERE length(tract) = 11 AND county_code IS NOT NULL"
        ).fetchone()
        rows.append(dict(column="upstream_county_vs_upstream_tract_prefix",
                         n_both_present=r[0], agreement=r[1]))
        r = con.execute("SELECT count(*) FILTER (WHERE length(tract) <> 11), count(tract) FROM base").fetchone()
        rows.append(dict(column="upstream_tract_malformed_length", n_both_present=r[1],
                         agreement=1 - r[0] / r[1] if r[1] else None, n_only_upstream=r[0]))
    out = pd.DataFrame(rows)
    ensure_dir(FILES_DIR)
    out.to_csv(FILES_DIR / f"01_geography_agreement_{source}.csv", index=False)
    print(out.to_string(index=False))


def main() -> None:
    ap = source_arg_parser(__doc__)
    ap.add_argument("--geography", choices=["auto", "tiger", "upstream"], default="auto")
    args = ap.parse_args()
    mode = args.geography
    if mode == "auto":
        mode = "tiger" if args.source == "real" else "upstream"
    paths = get_paths(args.source)
    out_dir = ensure_dir(paths["processed_dir"])
    out_path = out_dir / "01_pois_with_geographies.parquet"

    con = get_connection()
    src = f"read_parquet('{paths['pois']}')"
    total_in = con.execute(f"SELECT count(*) FROM {src}").fetchone()[0]
    con.execute(f"CREATE TABLE base AS SELECT * FROM {src} "
                f"WHERE latitude IS NOT NULL AND longitude IS NOT NULL")
    total = con.execute("SELECT count(*) FROM base").fetchone()[0]
    print(f"[{args.source}/{mode}] {total:,} POIs with coordinates "
          f"({total_in - total:,} dropped for missing coordinates)")
    if con.execute("SELECT count(DISTINCT gmap_id) FROM base").fetchone()[0] != total:
        raise SystemExit("gmap_id is not unique in the source POI table")

    h3 = """h3_latlng_to_cell_string(latitude, longitude, 8) AS h3_r8,
            h3_cell_to_parent(h3_latlng_to_cell_string(latitude, longitude, 8), 7) AS h3_r7,
            h3_cell_to_parent(h3_latlng_to_cell_string(latitude, longitude, 8), 6) AS h3_r6"""

    if mode == "tiger":
        upstream_cols = [r[0] for r in con.execute("DESCRIBE base").fetchall()]
        assign_geography(con, "base")
        if set(GEO_COLUMNS) & set(upstream_cols):
            write_agreement(con, args.source, upstream_cols)
        keep = [c for c in upstream_cols if c not in GEO_COLUMNS]
        cols = ", ".join(f"b.{quote_col(c)}" for c in keep)
        con.execute(f"""
            CREATE TABLE pois_with_geo AS
            SELECT {cols}, {', '.join('g.' + quote_col(c) for c in GEO_COLUMNS)}, {h3}
            FROM base b JOIN geo_assigned g USING (gmap_id)""")
    else:
        ct = con.execute(
            "SELECT count(*) FROM base WHERE state_code IS NULL AND regexp_full_match(tract, '09[0-9]{9}')"
        ).fetchone()[0]
        print(f"  Connecticut POIs with state/county inferred from tract: {ct:,}")
        con.execute(f"CREATE TABLE pois_with_geo AS SELECT *, {h3} FROM ({_ct_repair_select()})")

    validate(con, mode)
    con.execute(f"COPY pois_with_geo TO '{out_path}' (FORMAT PARQUET)")
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()
