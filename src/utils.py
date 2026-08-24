"""Shared helpers used across the numbered pipeline scripts."""

from __future__ import annotations

import argparse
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
    """Open a DuckDB connection with the h3 community extension loaded."""
    con = duckdb.connect(database=":memory:", read_only=read_only)
    con.execute("INSTALL h3 FROM community")
    con.execute("LOAD h3")
    return con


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
    columns, n_venues, n_categories. Does NOT set a suppression/scene_valid
    flag -- that threshold is determined empirically by
    09_validate_spatial_stability.py and applied afterward.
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
