"""Shared helpers used across the numbered pipeline scripts."""

from __future__ import annotations

import argparse
import os
from pathlib import Path

import duckdb

from config import SCENE_COLUMNS, YEAR_RANGE


def quote_col(name: str) -> str:
    """Quote a column name for use in a DuckDB SQL string."""
    return f'"{name}"'


def scene_columns_sql(prefix: str = "") -> str:
    """Comma-separated, quoted scene column list for SELECT/GROUP BY clauses."""
    cols = [f"{prefix}{quote_col(c)}" for c in SCENE_COLUMNS]
    return ", ".join(cols)


def get_connection(read_only: bool = False) -> duckdb.DuckDBPyConnection:
    """Open a DuckDB connection with the h3 community extension loaded.

    The extension is a runtime dependency. Set CULTURAL_SCENES_H3_EXTENSION_PATH
    to a pre-downloaded ``h3.duckdb_extension`` for offline use; otherwise it
    is installed from the DuckDB community repository only if not already
    installed. Use ``environment_versions()`` to record the versions used.
    """
    con = duckdb.connect(database=":memory:", read_only=read_only)
    ext_path = os.environ.get("CULTURAL_SCENES_H3_EXTENSION_PATH")
    if ext_path:
        con.execute(f"LOAD '{ext_path}'")
        return con
    installed = con.execute(
        "SELECT installed FROM duckdb_extensions() WHERE extension_name = 'h3'"
    ).fetchone()
    if not (installed and installed[0]):
        con.execute("INSTALL h3 FROM community")
    con.execute("LOAD h3")
    return con


def environment_versions() -> dict[str, str | None]:
    """DuckDB and h3-extension versions, for reproducibility records."""
    con = get_connection()
    row = con.execute(
        "SELECT extension_version FROM duckdb_extensions() WHERE extension_name = 'h3'"
    ).fetchone()
    return {"duckdb": duckdb.__version__, "h3_extension": row[0] if row else None}


def source_arg_parser(description: str) -> argparse.ArgumentParser:
    """Standard --source {toy,real} CLI parser shared by every pipeline step."""
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument(
        "--source",
        choices=["toy", "real"],
        default="toy",
        help="Which dataset to run against: the committed synthetic sample "
        "('toy', default) or the real external corpus ('real').",
    )
    return parser


def ensure_dir(path: Path) -> Path:
    path.mkdir(parents=True, exist_ok=True)
    return path


def aggregate_by_geo(
    con: duckdb.DuckDBPyConnection,
    venue_scenes_path: Path,
    poi_categories_path: Path,
    geo_col: str,
    table_name: str,
) -> None:
    """Aggregate venue-level scenes to geo x year cells.

    Shared by 05_aggregate_h3.py / 06_aggregate_zcta.py / 07_aggregate_tract.py
    (H3 r6/r7/r8, ZCTA, and tract are the same aggregation over a different
    geo column) to avoid three near-duplicate copies of this SQL.

    A venue is "active" in year Y iff first_review_year <= Y <=
    last_review_year (the first/last-review lifecycle proxy from
    04_compute_venue_scenes.py). Venues with no lifecycle data (no reviews
    matched) cannot be attributed to a year and are excluded here.

    Produces a table with: geo_id, year, mean of each of the 15 scene
    columns, n_venues, n_categories. The venue count lets users assess
    reliability using the bootstrap results from 09_validate_spatial_stability.py.
    """
    scene_means = ", ".join(f"AVG({quote_col(c)}) AS {quote_col(c)}" for c in SCENE_COLUMNS)
    year_start, year_end = YEAR_RANGE[0], YEAR_RANGE[-1] + 1

    con.execute(f"""
        CREATE OR REPLACE TABLE active_venue_years AS
        SELECT v.*, y.year
        FROM read_parquet('{venue_scenes_path}') v, UNNEST(range({year_start}, {year_end})) AS y(year)
        WHERE v.first_review_year IS NOT NULL
          AND y.year BETWEEN v.first_review_year AND v.last_review_year
          AND v.{geo_col} IS NOT NULL
    """)

    con.execute(f"""
        CREATE OR REPLACE TABLE {table_name}_scenes AS
        SELECT {geo_col} AS geo_id, year, {scene_means}, COUNT(*) AS n_venues
        FROM active_venue_years
        GROUP BY geo_id, year
    """)

    con.execute(f"""
        CREATE OR REPLACE TABLE {table_name}_categories AS
        SELECT a.{geo_col} AS geo_id, a.year, COUNT(DISTINCT c.category) AS n_categories
        FROM active_venue_years a
        JOIN read_parquet('{poi_categories_path}') c ON a.gmap_id = c.gmap_id
        GROUP BY geo_id, year
    """)

    con.execute(f"""
        CREATE OR REPLACE TABLE {table_name} AS
        SELECT s.*, COALESCE(cat.n_categories, 0) AS n_categories
        FROM {table_name}_scenes s
        LEFT JOIN {table_name}_categories cat USING (geo_id, year)
    """)


def restrict_to_states_and_dc(
    con: duckdb.DuckDBPyConnection,
    table_name: str,
    geo_col: str,
    source_geographies_path: Path,
) -> None:
    """Keep only geographies represented by a POI in a state or D.C.

    Selecting eligible geography IDs first retains other venues in those same
    units even when their state code is missing, matching the map's footprint
    rule. State FIPS 01–56 includes the 50 states and District of Columbia.
    """
    con.execute(f"""
        CREATE OR REPLACE TEMP TABLE eligible_geographies AS
        SELECT DISTINCT {quote_col(geo_col)} AS geo_id
        FROM read_parquet('{source_geographies_path}')
        WHERE {quote_col(geo_col)} IS NOT NULL AND state_code BETWEEN 1 AND 56
    """)
    con.execute(f"""
        DELETE FROM {table_name}
        WHERE geo_id NOT IN (SELECT geo_id FROM eligible_geographies)
    """)
