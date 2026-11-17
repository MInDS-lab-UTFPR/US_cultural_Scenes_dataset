"""Venue-weighted state means of the 15 dimensions (venues active in 2021) for the About-page maps.

Writes public/data/states-2021.json: {dimension: {state_fips: mean}} plus venue counts.
"""

import json
from pathlib import Path
import duckdb

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "website/public/data/states-2021.json"
YEAR = 2021
venues = ROOT / "data/processed/real/04_venue_scenes.parquet"
geo = ROOT / "data/processed/real/01_pois_with_geographies.parquet"
dims = [
    "Charisma", "Corporateness", "Egalitarian", "Ethnicity", "Exhibitionism", "Formality",
    "Glamour", "Locality", "Neighborliness", "Rationality", "Self-Expression", "State",
    "Tradition", "Transgression", "Utilitarian",
]
con = duckdb.connect()
means = ", ".join(f'avg(v."{d}") AS "{d}"' for d in dims)
rows = con.execute(
    f"""SELECT lpad(CAST(g.state_code AS VARCHAR), 2, '0') AS fips, count(*) AS n, {means}
        FROM '{venues}' v JOIN '{geo}' g USING (gmap_id)
        WHERE v.first_review_year <= {YEAR} AND v.last_review_year >= {YEAR}
          AND g.state_code IS NOT NULL
        GROUP BY 1"""
).fetchall()
out = {"year": YEAR, "n_venues": {r[0]: r[1] for r in rows}}
for i, d in enumerate(dims):
    out[d] = {r[0]: round(r[2 + i], 4) for r in rows}
OUT.write_text(json.dumps(out, separators=(",", ":")))
print(len(rows), "states;", sum(r[1] for r in rows), "venues")
