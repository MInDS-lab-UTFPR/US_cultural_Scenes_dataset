"""Shared helpers for the spatial comparison of embedding models (step 14 and
notebook 06): venue and unit scene vectors under any alternative mapping from
step 11, and the per-unit agreement metrics."""

from __future__ import annotations

from pathlib import Path

import duckdb
import numpy as np
import pandas as pd

from config import SCENE_COLUMNS, YEAR_RANGE
from mapping_robustness import alt_mapping_path
from utils import quote_col

# Geography columns of 04_venue_scenes.parquet, in the order of the resolutions.
GEO_LEVELS = {"h3_r6": "H3 r6", "h3_r7": "H3 r7", "h3_r8": "H3 r8", "zipcode": "ZCTA", "tract": "Tract"}
REFERENCE_YEAR = 2019  # a year inside YEAR_RANGE; units hold the venues active in it

_SCENE_SQL = ", ".join(quote_col(c) for c in SCENE_COLUMNS)


def table_name(model: str) -> str:
    return "vv_" + "".join(ch if ch.isalnum() else "_" for ch in model)


def load_active_venues(con: duckdb.DuckDBPyConnection, processed_dir: Path, year: int = REFERENCE_YEAR) -> None:
    """Create table `active`: venues with geography that are active in `year`
    (same rule as aggregate_by_geo in utils.py)."""
    if year not in YEAR_RANGE:
        raise ValueError(f"year must be in {YEAR_RANGE[0]}-{YEAR_RANGE[-1]}")
    geo = ", ".join(GEO_LEVELS)
    con.execute(f"""
        CREATE OR REPLACE TABLE active AS
        SELECT gmap_id, {geo} FROM read_parquet('{processed_dir / "04_venue_scenes.parquet"}')
        WHERE first_review_year IS NOT NULL AND {year} BETWEEN first_review_year AND last_review_year
    """)


def load_venue_vectors(con: duckdb.DuckDBPyConnection, processed_dir: Path, model: str) -> str:
    """Create the venue scene vectors (mean over the venue's categories of the
    vectors `model` assigns, step 11) for the active venues; returns the table name."""
    mapping = pd.read_parquet(alt_mapping_path(processed_dir, model), columns=["category", *SCENE_COLUMNS])
    con.register("alt_mapping", mapping)
    name = table_name(model)
    means = ", ".join(f"AVG(m.{quote_col(c)}) AS {quote_col(c)}" for c in SCENE_COLUMNS)
    con.execute(f"""
        CREATE OR REPLACE TABLE {name} AS
        SELECT a.gmap_id, {means}
        FROM active a
        JOIN read_parquet('{processed_dir / "02_poi_categories_long.parquet"}') c ON a.gmap_id = c.gmap_id
        JOIN alt_mapping m ON c.category = m.category
        GROUP BY a.gmap_id
    """)
    con.unregister("alt_mapping")
    return name


def unit_vectors(con: duckdb.DuckDBPyConnection, geo_col: str, model_table: str,
                 base_table: str | None = None, unit_ids: list[str] | None = None) -> pd.DataFrame:
    """Mean scene vector and venue count per unit. With `base_table`, also the
    mean over the unit's venues of the venue-level Euclidean distance to the
    baseline (`venue_dist`), which the unit-level distance can only be smaller than."""
    where = "" if unit_ids is None else f"WHERE a.{geo_col} IN ({', '.join(repr(str(u)) for u in unit_ids)})"
    means = ", ".join(f"AVG(v.{quote_col(c)}) AS {quote_col(c)}" for c in SCENE_COLUMNS)
    venue_dist = ""
    join_base = ""
    if base_table is not None:
        sq = " + ".join(f"pow(v.{quote_col(c)} - b.{quote_col(c)}, 2)" for c in SCENE_COLUMNS)
        venue_dist = f", AVG(sqrt({sq})) AS venue_dist"
        join_base = f"JOIN {base_table} b ON a.gmap_id = b.gmap_id"
    return con.execute(f"""
        SELECT a.{geo_col} AS geo_id, COUNT(*) AS n_venues, {means}{venue_dist}
        FROM active a JOIN {model_table} v ON a.gmap_id = v.gmap_id {join_base}
        {where} {"AND" if where else "WHERE"} a.{geo_col} IS NOT NULL
        GROUP BY a.{geo_col}
    """).df()


def _row_pearson(x: np.ndarray, y: np.ndarray) -> np.ndarray:
    x = x - x.mean(axis=1, keepdims=True)
    y = y - y.mean(axis=1, keepdims=True)
    den = np.sqrt((x * x).sum(axis=1) * (y * y).sum(axis=1))
    with np.errstate(invalid="ignore", divide="ignore"):
        return (x * y).sum(axis=1) / den


def agreement(base: np.ndarray, alt: np.ndarray, national_mean: np.ndarray) -> pd.DataFrame:
    """Per-unit agreement between two (n_units, 15) arrays of unit vectors.

    distance     Euclidean distance (scores run 1-5, so at most sqrt(15 * 16))
    r_profile    Pearson r across the 15 dimensions of the two vectors; high almost
                 everywhere because every unit scores near 3 on most dimensions
    r_deviation  the same r after subtracting the national mean vector from both,
                 i.e. do the two models agree on what makes the unit distinctive
    dominant_same  both models single out the same dimension as the one
                 furthest above the national mean
    """
    dev_b, dev_a = base - national_mean, alt - national_mean
    return pd.DataFrame({
        "distance": np.linalg.norm(alt - base, axis=1),
        "r_profile": _row_pearson(base, alt),
        "r_deviation": _row_pearson(dev_b, dev_a),
        "dominant_same": dev_b.argmax(axis=1) == dev_a.argmax(axis=1),
    })
