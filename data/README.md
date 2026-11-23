# Data

This directory documents the datasets produced by the pipeline in `src/`
for the **U.S. Cultural Scenes dataset** Data Descriptor. **Most data files are not included here** —
either because they're small synthetic fixtures used to demonstrate the
pipeline (`data/raw/toy/`, `data/processed/toy/`, both committed), or because
they're the real release products, deposited on Zenodo
(doi:10.5281/zenodo.23645534) and not duplicated here (`data/processed/real/`,
gitignored — see *Data Availability* below).

## What this dataset is (and isn't)

These datasets describe **the cultural characteristics expressed by the
observed amenity environment** of a place — not the culture of the people
who live there. A neighborhood's scene profile reflects what kinds of
venues are present and how those venues have been shown to symbolically
code (glamorous, traditionalistic, egalitarian, etc.), not a survey of
residents' values or identity. See the Limitations section of the main [`README.md`](../README.md) for the full set of interpretive caveats.

## Directory structure

```
data/
├── nghis/                                   NHGIS population extract notes (zip not distributed)
├── raw/
│   └── toy/                                 synthetic sample (no Google content), committed
│       ├── pois.parquet
│       ├── reviews.duckdb
│       └── category_scene_mapping.csv
└── processed/
    ├── toy/                                 pipeline run on the toy sample, committed
    └── real/                                pipeline run on the real corpus, gitignored
        ├── urban_scenes_h3_r6.parquet        Level 1 — H3 resolution 6
        ├── urban_scenes_h3_r7.parquet        Level 1 — H3 resolution 7
        ├── urban_scenes_h3_r8.parquet        Level 1 — H3 resolution 8 (finest)
        ├── urban_scenes_zcta.parquet         Level 1 — ZIP Code Tabulation Area
        └── urban_scenes_tract.parquet        Level 1 — Census tract
```

Intermediate files (`01_pois_with_geographies.parquet` ...
`04_venue_scenes.parquet`) are also written to `processed/<source>/` as
pipeline checkpoints; they carry venue-level (not yet geographically
aggregated) data and are not part of the released dataset.

## Real-data provenance

| Input | Source |
|---|---|
| Google Places venues (categories, coordinates, geography joins) | Google Places. ZCTA/tract/county/CBSA/state codes are assigned in `src/01_prepare_geographies.py` by point-in-polygon join to 2025 TIGER/Line boundaries (`src/geography.py`) |
| Reviews (2015–2021, used for venue lifecycle) | ~658.6M reviews, used only to derive `first_review_year`/`last_review_year` per venue — never redistributed |
| Category → scene mapping | Cross-platform SBERT transfer (scenes seed → Yelp → Google Places, `all-MiniLM-L6-v2`), per Gubert, Santos, Delgado, Silver & Silva (2025), *"Urban Cultural Signature with Web Data: A Case Study with Google Places Venues,"* Journal of Internet Services and Applications 16(1), 388–406. https://doi.org/10.5753/jisa.2025.5155 (an earlier use is the ASONAM 2024 paper "Culture Fingerprint", https://doi.org/10.1007/978-3-031-78538-2_25) |
| Google Places category taxonomy (for provenance/reference) | https://developers.google.com/maps/documentation/places/web-service/supported_types |

The source POI table contains 48,935 Connecticut venues with 2025 Census
tract GEOIDs beginning `09`, but missing state and county-equivalent codes.
`01_prepare_geographies.py` recovers state code `09` and the five-digit
planning-region code from those tract IDs without changing the source file.
The 2025 Connecticut tract and county-equivalent IDs are retained in the
processed products. The geographic-coverage notebook uses detailed 2020
Connecticut tract boundaries to assign those POIs to the former eight counties
and matching tracts solely for comparison with the 2017–2021 ACS population
extract; it does not replace the released 2025 tract identifiers.

## Level 1 — Spatial scene profiles (`urban_scenes_*.parquet`)

One row per (geographic unit, year), 2015–2021. Columns:

| Variable | Description |
|---|---|
| `geo_id` | Spatial-unit identifier: H3 cell string (r6/r7/r8), ZCTA code, or 11-digit Census tract FIPS |
| `year` | Reference year (2015–2021) |
| `Charisma`, `Corporateness`, `Egalitarian`, `Ethnicity`, `Exhibitionism`, `Formality`, `Glamour`, `Locality`, `Neighborliness`, `Rationality`, `Self-Expression`, `State`, `Tradition`, `Transgression`, `Utilitarian` | Mean Scenes Theory dimension score across establishments active in that geo × year |
| `n_venues` | Number of establishments active in that geo × year (venue counted as active iff `first_review_year <= year <= last_review_year`) |
| `n_categories` | Number of distinct Google Places categories observed among those active establishments |

Row counts (real corpus, all years pooled):

| File | Geo × year rows | Distinct cells | Size |
|---|---:|---:|---:|
| `urban_scenes_h3_r6.parquet` | 608,799 | 107,684 | 38 MB |
| `urban_scenes_h3_r7.parquet` | 1,637,718 | 304,101 | 88 MB |
| `urban_scenes_h3_r8.parquet` | 3,754,121 | 696,365 | 171 MB |
| `urban_scenes_zcta.parquet` | 213,871 | 32,083 | 20 MB |
| `urban_scenes_tract.parquet` | 585,498 | 84,132 | 60 MB |

All five spatial release files are limited to geographies in the 50 states and
D.C. footprint. A geography is included when at least one source POI in it has
a state FIPS code from 01 through 56; venues with missing state codes remain
included when they share an eligible geography. The geographic-coverage map
counts all distinct POIs in 107,917 occupied H3 r6 cells. The H3 scene panel
contains 107,684 cells because it includes only cell-years with at least one
review-active venue.

**Small-count reliability**: cosine similarity between a bootstrap
subsample's mean scene vector and its cell's full-sample mean saturates
above 0.999 even at N=10 (scene vectors share a dominant baseline direction
across venues, which cosine similarity is lenient toward). L2 distance to
the full-sample mean is a more informative diagnostic and decreases
steadily from a median of ~0.41 at N=10 to ~0.05 at N=200 (see
`results/files/09_spatial_stability_bootstrap_real.csv`). There is no
universal reliability cutoff: use `n_venues` and the bootstrap curve to
choose a suitable minimum count for analyses sensitive to small-sample noise.

## Category-to-scene mapping (`data/raw/*/category_scene_mapping.csv`)

`category` (Google Places category string) → 15 scene-dimension scores.
Contains category *labels* and derived scores only — no establishment
records, coordinates, or reviews — and is released alongside the aggregated
datasets under the same CC-BY-NC-4.0 license (see `data/LICENSE`). The real
mapping table (4,569 categories) lives outside this repository; see
*Data Availability*.

## Data Availability

**Open** (this repository + the Zenodo deposit, doi:10.5281/zenodo.23645534, version 1.0.0):
- H3 r6/r7/r8, ZCTA, and tract scene datasets (`urban_scenes_*.parquet`)
- Category-to-scene mapping table
- This data dictionary and the full processing code in `src/`

**Not redistributed**:
- Individual Google Places establishment records (names, exact coordinates)
- Raw reviews, review text, user identifiers
- Any other proprietary source records

**Reproducibility**: `src/00_generate_toy_sample.py` produces a small,
fully synthetic sample with the same schema as the real sources (no Google
content). Every pipeline script accepts `--source {toy,real}`; researchers
with legitimate access to Google Places / equivalent venue data can point
`src/config.py` at their own copies and reproduce the exact same derived
products.

## License

Code in `src/` and `notebooks/` is MIT-licensed (`../LICENSE`). The
released datasets in this directory are CC-BY-NC-4.0 (`LICENSE`).
