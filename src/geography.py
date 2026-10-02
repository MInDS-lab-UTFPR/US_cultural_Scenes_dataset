"""Assign Census geography to POIs by point-in-polygon join against TIGER/Line.

Layers (TIGER/Line, vintage ``TIGER_YEAR``): ZCTA (zcta520), tracts (one file
per state/territory), county, CBSA and state. Shapefiles are downloaded once
into ``TIGER_CACHE_DIR`` (override with CULTURAL_SCENES_TIGER_DIR) and read in
DuckDB through the ``spatial`` extension; no geopandas needed.

State and county codes are taken from the matched tract's GEOID, so
Connecticut's county-equivalent planning regions (09110-09190, as in the 2025
tract file) are handled with no special casing.

Points that fall in no polygon (water, offshore, bad coordinates; ZCTA and CBSA
also have legitimate gaps) get NULL for that layer. A point on a shared edge
matches the polygon with the smallest GEOID, so the result is deterministic.
"""

from __future__ import annotations

import os
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from config import REPO_ROOT

TIGER_YEAR = 2025
TIGER_BASE = f"https://www2.census.gov/geo/tiger/TIGER{TIGER_YEAR}"
TIGER_CACHE_DIR = Path(
    os.environ.get(
        "CULTURAL_SCENES_TIGER_DIR", REPO_ROOT / "data" / "external" / f"tiger{TIGER_YEAR}"
    )
)

# 50 states + DC + territories that have TIGER tract files.
STATE_FIPS = [
    f"{i:02d}"
    for i in list(range(1, 3)) + list(range(4, 7)) + list(range(8, 14))
    + list(range(15, 43)) + list(range(44, 52)) + list(range(53, 57))
] + ["60", "66", "69", "72", "78"]

GEO_COLUMNS = [
    "zipcode", "tract", "county_code", "county_name",
    "state_code", "state_name", "cbsa_code", "cbsa_name",
]


def _download(url: str, dest: Path) -> None:
    if dest.exists():
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    for attempt in range(3):
        try:
            urllib.request.urlretrieve(url, tmp)
            tmp.rename(dest)
            return
        except Exception:
            if attempt == 2:
                raise


def fetch_tiger_layers() -> dict:
    """Download (if needed) and return local paths of all TIGER files used."""
    layers = {
        "zcta": (f"ZCTA520/tl_{TIGER_YEAR}_us_zcta520.zip", TIGER_CACHE_DIR / "zcta.zip"),
        "county": (f"COUNTY/tl_{TIGER_YEAR}_us_county.zip", TIGER_CACHE_DIR / "county.zip"),
        "cbsa": (f"CBSA/tl_{TIGER_YEAR}_us_cbsa.zip", TIGER_CACHE_DIR / "cbsa.zip"),
        "state": (f"STATE/tl_{TIGER_YEAR}_us_state.zip", TIGER_CACHE_DIR / "state.zip"),
    }
    jobs = [(f"{TIGER_BASE}/{rel}", dest) for rel, dest in layers.values()]
    tracts = []
    for fips in STATE_FIPS:
        dest = TIGER_CACHE_DIR / "tracts" / f"tl_{TIGER_YEAR}_{fips}_tract.zip"
        jobs.append((f"{TIGER_BASE}/TRACT/{dest.name}", dest))
        tracts.append(dest)
    with ThreadPoolExecutor(max_workers=6) as ex:
        list(ex.map(lambda j: _download(*j), jobs))
    return {"zcta": layers["zcta"][1], "county": layers["county"][1],
            "cbsa": layers["cbsa"][1], "state": layers["state"][1], "tracts": tracts}


def _first_match(con, name: str, polys: str, attr_sql: str) -> None:
    """Create table ``name(lon, lat, <attrs>)`` for each distinct coordinate."""
    con.execute(f"""
        CREATE TABLE {name} AS
        SELECT lon, lat, * EXCLUDE (lon, lat, rn) FROM (
            SELECT c.lon, c.lat, {attr_sql},
                   row_number() OVER (PARTITION BY c.lon, c.lat ORDER BY p.geoid) AS rn
            FROM coords c JOIN {polys} p ON ST_Intersects(p.geom, c.pt)
        ) WHERE rn = 1""")


def assign_geography(con, pois_sql: str, out_table: str = "geo_assigned") -> None:
    """Create ``out_table(gmap_id, <GEO_COLUMNS>)`` for POIs in ``pois_sql``
    (a table/subquery with gmap_id, latitude, longitude)."""
    f = fetch_tiger_layers()
    con.execute("INSTALL spatial")
    con.execute("LOAD spatial")

    con.execute("CREATE TABLE tracts (geoid VARCHAR, statefp VARCHAR, countyfp VARCHAR, geom GEOMETRY)")
    for p in f["tracts"]:
        con.execute(f"INSERT INTO tracts SELECT GEOID, STATEFP, COUNTYFP, geom "
                    f"FROM ST_Read('/vsizip/{p}')")
    con.execute(f"CREATE TABLE zctas AS SELECT ZCTA5CE20 AS geoid, geom FROM ST_Read('/vsizip/{f['zcta']}')")
    con.execute(f"CREATE TABLE cbsas AS SELECT CBSAFP AS geoid, NAMELSAD AS name, geom "
                f"FROM ST_Read('/vsizip/{f['cbsa']}')")
    con.execute(f"CREATE TABLE counties AS SELECT GEOID AS geoid, NAMELSAD AS name "
                f"FROM ST_Read('/vsizip/{f['county']}')")
    con.execute(f"CREATE TABLE states AS SELECT STATEFP AS fp, replace(NAME, ' ', '_') AS name "
                f"FROM ST_Read('/vsizip/{f['state']}')")

    con.execute(f"""
        CREATE TABLE coords AS
        SELECT lon, lat, ST_Point(lon, lat) AS pt FROM (
            SELECT DISTINCT longitude AS lon, latitude AS lat FROM {pois_sql}
            WHERE latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180)""")

    _first_match(con, "m_tract", "tracts", "p.geoid AS tract, p.statefp, p.countyfp")
    _first_match(con, "m_zcta", "zctas", "p.geoid AS zipcode")
    _first_match(con, "m_cbsa", "cbsas", "p.geoid AS cbsa_code, p.name AS cbsa_name")

    con.execute(f"""
        CREATE TABLE {out_table} AS
        SELECT o.gmap_id,
               z.zipcode,
               t.tract,
               t.statefp || t.countyfp AS county_code,
               cn.name AS county_name,
               CAST(t.statefp AS BIGINT) AS state_code,
               s.name AS state_name,
               b.cbsa_code,
               b.cbsa_name
        FROM {pois_sql} o
        LEFT JOIN m_tract t ON t.lon = o.longitude AND t.lat = o.latitude
        LEFT JOIN m_zcta  z ON z.lon = o.longitude AND z.lat = o.latitude
        LEFT JOIN m_cbsa  b ON b.lon = o.longitude AND b.lat = o.latitude
        LEFT JOIN counties cn ON cn.geoid = t.statefp || t.countyfp
        LEFT JOIN states s ON s.fp = t.statefp""")
