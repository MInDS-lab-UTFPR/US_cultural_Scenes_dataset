"""Aggregate the released H3 resolution-6 panel to resolution-4 hexagons for the national overview.

Writes to public/data/:
  hex4.geojson          hexagon polygons (geo_id = H3 index)
  hex4-<year>.json      geo_id -> {scores, n_venues, n_categories}, same shape as the ZCTA annual files
Scores are venue-weighted means of the resolution-6 cells inside each parent hexagon.
"""

import json
from pathlib import Path
import duckdb
import h3

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "website/public/data"
RES = 4
source = ROOT / "data/processed/real/urban_scenes_h3_r6.parquet"
zcta = ROOT / "data/processed/real/urban_scenes_zcta.parquet"
for p in [source, zcta]:
    if not p.exists():
        raise SystemExit(f"Missing required local input: {p}. See website/README.md.")
con = duckdb.connect()
con.read_parquet(str(source)).create_view("cells")
dims = [
    r[0]
    for r in con.execute(f"DESCRIBE SELECT * FROM '{zcta}'").fetchall()
    if r[0] not in ["geo_id", "year", "n_venues", "n_categories"]
]
cells = [r[0] for r in con.execute("SELECT DISTINCT geo_id FROM cells").fetchall()]
parents = {c: h3.cell_to_parent(c, RES) for c in cells}
con.execute("CREATE TABLE pmap(geo_id VARCHAR, parent VARCHAR)")
con.executemany("INSERT INTO pmap VALUES (?, ?)", list(parents.items()))
weighted = ", ".join(
    f'sum("{d}" * n_venues) / sum(n_venues) AS "{d}"' for d in dims
)
years = [r[0] for r in con.execute("SELECT DISTINCT year FROM cells ORDER BY 1").fetchall()]
used = set()
for year in years:
    rows = con.execute(
        f"""SELECT parent, {weighted}, sum(n_venues) AS n_venues, max(n_categories) AS n_categories
            FROM cells JOIN pmap USING (geo_id) WHERE year = ? AND n_venues > 0 GROUP BY parent""",
        [year],
    ).fetchall()
    data = {}
    for parent, *rest in rows:
        scores = [round(float(v), 4) for v in rest[: len(dims)]]
        data[parent] = {
            "scores": scores,
            "n_venues": int(rest[len(dims)]),
            "n_categories": int(rest[len(dims) + 1]),
        }
    used.update(data)
    (OUT / f"hex{RES}-{year}.json").write_text(json.dumps(data, separators=(",", ":")))
features = []
for cell in sorted(used):
    ring = [[round(lng, 4), round(lat, 4)] for lat, lng in h3.cell_to_boundary(cell)]
    if max(p[0] for p in ring) - min(p[0] for p in ring) > 180:
        continue  # antimeridian-crossing cells (western Aleutians) are skipped
    ring.append(ring[0])
    features.append(
        {
            "type": "Feature",
            "properties": {"geo_id": cell},
            "geometry": {"type": "Polygon", "coordinates": [ring]},
        }
    )
(OUT / f"hex{RES}.geojson").write_text(
    json.dumps({"type": "FeatureCollection", "features": features}, separators=(",", ":"))
)
print(f"{len(features)} hexagons, years {years[0]}-{years[-1]}")
