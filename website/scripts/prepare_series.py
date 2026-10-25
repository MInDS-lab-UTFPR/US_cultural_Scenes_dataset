"""Per-dimension time series and national means for the selection sparkline and year scrubber.

Reads the same released panel as prepare_data.py and writes small files to public/data/:
  summary.json          national mean per dimension and year; latest-year mean by ZIP first digit
  series/<dimension>.json   area -> score per year (null when the area has no row that year)
"""

import json
from pathlib import Path
import duckdb

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "website/public/data"
(OUT / "series").mkdir(parents=True, exist_ok=True)
source = ROOT / "data/processed/real/urban_scenes_zcta.parquet"
if not source.exists():
    raise SystemExit(f"Missing required local input: {source}. See website/README.md.")
con = duckdb.connect()
con.read_parquet(str(source)).create_view("panel")
columns = [r[0] for r in con.execute("DESCRIBE panel").fetchall()]
dimensions = [
    c for c in columns if c not in ["geo_id", "year", "n_venues", "n_categories"]
]
years = [r[0] for r in con.execute("SELECT DISTINCT year FROM panel ORDER BY 1").fetchall()]
summary = {"years": years, "mean": {}, "zones": {}}
for dim in dimensions:
    rows = con.execute(f'SELECT geo_id, year, "{dim}" FROM panel').fetchall()
    values = {}
    sums = {y: [0.0, 0] for y in years}
    for geo_id, year, score in rows:
        values.setdefault(geo_id, [None] * len(years))[years.index(year)] = round(score, 2)
        sums[year][0] += score
        sums[year][1] += 1
    zones = con.execute(
        f'SELECT substr(geo_id, 1, 1), avg("{dim}"), count(*) FROM panel WHERE year = ? GROUP BY 1',
        [years[-1]],
    ).fetchall()
    summary["zones"][dim] = {d: [round(m, 4), n] for d, m, n in zones}
    summary["mean"][dim] = [round(sums[y][0] / sums[y][1], 3) for y in years]
    (OUT / "series" / f"{dim}.json").write_text(
        json.dumps({"years": years, "values": values}, separators=(",", ":"))
    )
(OUT / "summary.json").write_text(json.dumps(summary, separators=(",", ":")))
print(f"Wrote summary.json and {len(dimensions)} series files for {len(years)} years")
