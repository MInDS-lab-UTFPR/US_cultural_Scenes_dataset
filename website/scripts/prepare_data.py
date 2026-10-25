"""Prepare only released area aggregates and generalized boundaries for the browser."""

import argparse
import json
import subprocess
import urllib.request
from pathlib import Path
import duckdb

ROOT = Path(__file__).resolve().parents[2]
WEB = ROOT / "website"
OUT = WEB / "public/data"
CACHE = WEB / ".data-cache"
OUT.mkdir(parents=True, exist_ok=True)
CACHE.mkdir(exist_ok=True)
parser = argparse.ArgumentParser()
parser.add_argument(
    "--reuse-geometry",
    action="store_true",
    help="Reuse existing prepared geometry while rebuilding annual data",
)
args = parser.parse_args()
con = duckdb.connect()
con.execute("LOAD spatial")
source = ROOT / "data/processed/real/urban_scenes_zcta.parquet"
zcta = ROOT / "data/external/tiger2025/zcta.zip"
state = ROOT / "data/external/tiger2025/state.zip"
for p in [source, zcta, state]:
    if not p.exists():
        raise SystemExit(f"Missing required local input: {p}. See website/README.md.")
con.read_parquet(str(source)).create_view("panel")
columns = [r[0] for r in con.execute("DESCRIBE panel").fetchall()]
dimensions = [
    c for c in columns if c not in ["geo_id", "year", "n_venues", "n_categories"]
]
assert len(dimensions) == 15
assert (
    con.execute(
        "SELECT count(*) FROM (SELECT geo_id,year FROM panel GROUP BY ALL HAVING count(*)>1)"
    ).fetchone()[0]
    == 0
)
assert (
    con.execute(
        "SELECT count(*) FROM panel WHERE NOT regexp_full_match(geo_id,'[0-9]{5}')"
    ).fetchone()[0]
    == 0
)
for dim in dimensions:
    assert (
        con.execute(
            f'SELECT count(*) FROM panel WHERE "{dim}" IS NULL OR NOT isfinite("{dim}") OR "{dim}" NOT BETWEEN 1 AND 5'
        ).fetchone()[0]
        == 0
    ), dim


def collection(query, dest):
    features = []
    for geo_id, geometry, props in con.execute(query).fetchall():
        features.append(
            dict(
                type="Feature",
                id=geo_id,
                geometry=json.loads(geometry),
                properties=json.loads(props),
            )
        )
    dest.write_text(
        json.dumps(
            dict(type="FeatureCollection", features=features), separators=(",", ":")
        )
    )
    return {f["id"] for f in features}


if not args.reuse_geometry:
    print("Reading matching TIGER boundaries…", flush=True)
    con.execute(
        f"CREATE TABLE boundaries AS SELECT ZCTA5CE20 AS geo_id,geom FROM ST_Read('/vsizip/{zcta}')"
    )
    ids = collection(
        "SELECT geo_id, ST_AsGeoJSON(geom), to_json(struct_pack(geo_id := geo_id)) FROM boundaries WHERE geo_id IN (SELECT geo_id FROM panel)",
        CACHE / "zcta-raw.geojson",
    )
    expected = {
        r[0] for r in con.execute("SELECT DISTINCT geo_id FROM panel").fetchall()
    }
    assert ids == expected, f"Unmatched data IDs: {sorted(expected - ids)}"
    # Topology-aware simplification preserves shared borders and every polygon.
    subprocess.run(
        [
            str(WEB / "node_modules/.bin/mapshaper"),
            str(CACHE / "zcta-raw.geojson"),
            "-simplify",
            "weighted",
            "0.5%",
            "keep-shapes",
            "-o",
            str(OUT / "zctas.geojson"),
            "format=geojson",
            "precision=0.0001",
            "force",
        ],
        check=True,
    )
    # Mapshaper retains geo_id; MapLibre promotes that property to a stable feature ID.
    collection(
        f"SELECT STATEFP, ST_AsGeoJSON(ST_SimplifyPreserveTopology(geom,0.015)), to_json(struct_pack(name := NAME)) FROM ST_Read('/vsizip/{state}') WHERE STATEFP NOT IN ('60','66','69','72','78')",
        OUT / "states.geojson",
    )
else:
    ids = {
        f["properties"]["geo_id"]
        for f in json.loads((OUT / "zctas.geojson").read_text())["features"]
    }
    expected = {
        r[0] for r in con.execute("SELECT DISTINCT geo_id FROM panel").fetchall()
    }
    assert ids == expected, (
        "Cached geometry does not match this release; rerun without --reuse-geometry."
    )
# Decimal rounding can collapse an exceptionally small polygon. Restore its
# original geometry rather than silently dropping a released geographic area.
prepared = json.loads((OUT / "zctas.geojson").read_text())
empty_features = [
    f
    for f in prepared["features"]
    if not f["geometry"] or not f["geometry"].get("coordinates")
]
restored = [f["properties"]["geo_id"] for f in empty_features]
if restored:
    originals = dict(
        con.execute(
            f"SELECT ZCTA5CE20, ST_AsGeoJSON(geom) FROM ST_Read('/vsizip/{zcta}') WHERE ZCTA5CE20 IN (SELECT unnest(?))",
            [restored],
        ).fetchall()
    )
    for feature in empty_features:
        geo_id = feature["properties"]["geo_id"]
        assert geo_id in originals, f"No source geometry for {geo_id}"
        feature["geometry"] = json.loads(originals[geo_id])
if restored:
    (OUT / "zctas.geojson").write_text(json.dumps(prepared, separators=(",", ":")))
    print("Restored tiny polygons at original precision:", restored, flush=True)
assert all(
    f["geometry"] and f["geometry"].get("coordinates") for f in prepared["features"]
)
del prepared
city_source = CACHE / "natural-earth-cities.geojson"
if not city_source.exists():
    urllib.request.urlretrieve(
        "https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson/ne_10m_populated_places_simple.geojson",
        city_source,
    )
cities = json.loads(city_source.read_text())
cities["features"] = [
    f
    for f in cities["features"]
    if f["properties"].get("adm0name") == "United States of America"
    and f["properties"].get("scalerank", 99) <= 4
]
for f in cities["features"]:
    f["properties"] = {
        "name": f["properties"]["name"],
        "rank": f["properties"].get("scalerank", 4),
    }
(OUT / "cities.geojson").write_text(json.dumps(cities, separators=(",", ":")))
years = [
    r[0]
    for r in con.execute("SELECT DISTINCT year FROM panel ORDER BY year").fetchall()
]
annual = {}
for year in years:
    payload = {}
    for row in con.execute(
        "SELECT * FROM panel WHERE year=? ORDER BY geo_id", [year]
    ).fetchall():
        record = dict(zip(columns, row))
        payload[record["geo_id"]] = {
            "scores": [record[c] for c in dimensions],
            "n_venues": record["n_venues"],
            "n_categories": record["n_categories"],
        }
    annual[str(year)] = f"{year}.json"
    (OUT / f"{year}.json").write_text(
        json.dumps(payload, separators=(",", ":"), allow_nan=False)
    )
    assert json.loads((OUT / f"{year}.json").read_text()) == payload, (
        f"Export round-trip mismatch for {year}"
    )

manifest = dict(
    years=years,
    dimensions=dimensions,
    geometry="zctas.geojson",
    states="states.geojson",
    cities="cities.geojson",
    annual=annual,
    boundaryVintage=2025,
    preparationVersion=1,
    provenance="Local urban_scenes_zcta.parquet; Census TIGER/Line 2025 ZCTA520 and states; Natural Earth populated places (public domain).",
)
(OUT / "manifest.json").write_text(json.dumps(manifest, indent=2))
assert len(json.loads((OUT / "states.geojson").read_text())["features"]) == 51, (
    "Expected fifty states and DC"
)
assert years == list(range(2015, 2022)), "Unexpected release years"
(CACHE / "zcta-raw.geojson").unlink(missing_ok=True)
print(f"Validated {len(ids):,} matching areas; years {years}.")
for path in sorted(OUT.glob("*")):
    print(f"{path.name}: {path.stat().st_size / 1e6:.2f} MB")
