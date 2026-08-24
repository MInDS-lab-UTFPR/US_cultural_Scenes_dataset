"""Generate a small, fully synthetic sample with no Google content.

The pipeline scripts (01-10) run identically against this toy sample
(--source toy, the default) or against the real external corpus
(--source real). The toy sample intentionally does NOT include precomputed
scene columns on its POIs, unlike the real data — so running the toy
pipeline actually exercises the category-to-scene mapping step
(03_map_scenes.py), demonstrating the full method end to end.

Output:
    data/raw/toy/pois.parquet              synthetic POIs
    data/raw/toy/reviews.duckdb             synthetic reviews (table: reviews)
    data/raw/toy/category_scene_mapping.csv synthetic category -> 15-dim scores
"""

from __future__ import annotations

import random
from datetime import datetime, timedelta, timezone

import duckdb
import pandas as pd

from config import SCENE_COLUMNS, TOY_RAW_DIR
from utils import ensure_dir

SEED = 20260824
random.seed(SEED)

N_POIS = 3000
CATEGORIES = [
    "Bakery",
    "Gym",
    "Museum",
    "Coffee Shop",
    "Hardware Store",
    "Bookstore",
    "Bar",
    "Art Gallery",
    "Auto Repair Shop",
    "Grocery Store",
    "Yoga Studio",
    "Barber Shop",
    "Furniture Store",
    "Ice Cream Shop",
    "Community Center",
]

# Six synthetic "ZIP code" neighborhoods, each with its own lat/lon centroid,
# tract/county/state/CBSA identifiers, spread wide enough apart that H3 cells
# at resolutions 6-8 meaningfully differ between them.
GEOGRAPHIES = [
    {"zipcode": "10001", "tract": "36061000100", "county_code": "36061",
     "county_name": "New York County", "state_code": 36, "state_name": "New York",
     "cbsa_code": "35620", "cbsa_name": "New York-Newark-Jersey City, NY-NJ-PA Metro Area",
     "lat": 40.7506, "lon": -73.9972},
    {"zipcode": "60601", "tract": "17031839100", "county_code": "17031",
     "county_name": "Cook County", "state_code": 17, "state_name": "Illinois",
     "cbsa_code": "16980", "cbsa_name": "Chicago-Naperville-Elgin, IL-IN-WI Metro Area",
     "lat": 41.8853, "lon": -87.6221},
    {"zipcode": "77002", "tract": "48201310100", "county_code": "48201",
     "county_name": "Harris County", "state_code": 48, "state_name": "Texas",
     "cbsa_code": "26420", "cbsa_name": "Houston-The Woodlands-Sugar Land, TX Metro Area",
     "lat": 29.7565, "lon": -95.3697},
    {"zipcode": "85001", "tract": "04013001100", "county_code": "04013",
     "county_name": "Maricopa County", "state_code": 4, "state_name": "Arizona",
     "cbsa_code": "38060", "cbsa_name": "Phoenix-Mesa-Chandler, AZ Metro Area",
     "lat": 33.4484, "lon": -112.0740},
    {"zipcode": "90012", "tract": "06037206020", "county_code": "06037",
     "county_name": "Los Angeles County", "state_code": 6, "state_name": "California",
     "cbsa_code": "31080", "cbsa_name": "Los Angeles-Long Beach-Anaheim, CA Metro Area",
     "lat": 34.0574, "lon": -118.2429},
    {"zipcode": "45202", "tract": "39061001100", "county_code": "39061",
     "county_name": "Hamilton County", "state_code": 39, "state_name": "Ohio",
     "cbsa_code": "17140", "cbsa_name": "Cincinnati, OH-KY-IN Metro Area",
     "lat": 39.1031, "lon": -84.5120},
]


def generate_mapping_table() -> pd.DataFrame:
    rows = []
    for cat in CATEGORIES:
        scores = {dim: round(random.uniform(1.0, 5.0), 2) for dim in SCENE_COLUMNS}
        rows.append({"category": cat, **scores})
    return pd.DataFrame(rows)


def generate_pois() -> pd.DataFrame:
    rows = []
    for i in range(N_POIS):
        geo = random.choice(GEOGRAPHIES)
        n_cats = random.randint(1, 3)
        cats = random.sample(CATEGORIES, n_cats)
        rows.append({
            "gmap_id": f"toy_venue_{i:06d}",
            "name": f"Toy Venue {i}",
            "latitude": geo["lat"] + random.uniform(-0.01, 0.01),
            "longitude": geo["lon"] + random.uniform(-0.01, 0.01),
            "categories": " | ".join(cats),
            "zipcode": geo["zipcode"],
            "county_code": geo["county_code"],
            "county_name": geo["county_name"],
            "state_code": geo["state_code"],
            "state_name": geo["state_name"],
            "cbsa_code": geo["cbsa_code"],
            "cbsa_name": geo["cbsa_name"],
            "tract": geo["tract"],
        })
    return pd.DataFrame(rows)


def generate_reviews(pois: pd.DataFrame) -> pd.DataFrame:
    rows = []
    review_id = 0
    epoch = datetime(2015, 1, 1, tzinfo=timezone.utc)
    for gmap_id in pois["gmap_id"]:
        first_year = random.randint(2015, 2020)
        last_year = random.randint(first_year, 2021)
        window_start = datetime(first_year, 1, 1, tzinfo=timezone.utc)
        window_end = datetime(last_year, 12, 31, tzinfo=timezone.utc)
        span_days = max((window_end - window_start).days, 1)
        n_reviews = random.randint(5, 40)
        for _ in range(n_reviews):
            ts = window_start + timedelta(days=random.randint(0, span_days))
            rows.append({
                "user_id": f"toy_user_{random.randint(0, 500):05d}",
                "time_ms": int((ts - epoch).total_seconds() * 1000),
                "review_time": ts,
                "rating": float(random.randint(1, 5)),
                "text": "",
                "pics": None,
                "gmap_id": gmap_id,
            })
            review_id += 1
    return pd.DataFrame(rows)


def main() -> None:
    ensure_dir(TOY_RAW_DIR)

    mapping = generate_mapping_table()
    mapping_path = TOY_RAW_DIR / "category_scene_mapping.csv"
    mapping.to_csv(mapping_path, index=False)
    print(f"Wrote {len(mapping)} categories -> {mapping_path}")

    pois = generate_pois()
    pois_path = TOY_RAW_DIR / "pois.parquet"
    pois.to_parquet(pois_path, index=False)
    print(f"Wrote {len(pois)} POIs -> {pois_path}")

    reviews = generate_reviews(pois)
    reviews_path = TOY_RAW_DIR / "reviews.duckdb"
    reviews_path.unlink(missing_ok=True)
    con = duckdb.connect(str(reviews_path))
    con.execute("CREATE TABLE reviews AS SELECT * FROM reviews")
    n = con.execute("SELECT COUNT(*) FROM reviews").fetchone()[0]
    con.close()
    print(f"Wrote {n} reviews -> {reviews_path}")


if __name__ == "__main__":
    main()
