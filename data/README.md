# Data

This directory documents the datasets produced by the pipeline in `src/`
for the **US Cultural Scenes Atlas** Data Descriptor. As with the companion
mobility paper's repository, **most data files are not included here** —
either because they're small synthetic fixtures used to demonstrate the
pipeline (`data/raw/toy/`, `data/processed/toy/`, both committed), or because
they're real release-candidate outputs pending deposit at a data repository
with a DOI (`data/processed/real/`, gitignored — see *Data Availability*
below).

## What this dataset is (and isn't)

These datasets describe **the cultural characteristics expressed by the
observed amenity environment** of a place — not the culture of the people
who live there. A neighborhood's scene profile reflects what kinds of
venues are present and how those venues have been shown to symbolically
code (glamorous, traditionalistic, egalitarian, etc.), not a survey of
residents' values or identity. See *Usage Notes* (to be expanded in the
manuscript) for the full set of interpretive caveats.

## Directory structure

```
data/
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
| Google Places venues (categories, coordinates, geography joins) | Google Places, joined to 2025 TIGER/Line ZCTA/tract/county/CBSA boundaries |
| Reviews (2015–2021, used for venue lifecycle) | ~658.6M reviews, used only to derive `first_review_year`/`last_review_year` per venue — never redistributed |
| Category → scene mapping | Cross-platform SBERT transfer (scenes seed → Yelp → Google Places, `all-MiniLM-L6-v2`), per Gubert, Santos, Delgado, Silver & Silva (2025), *"Culture Fingerprint: Identification of Culturally Similar Urban Areas Using Google Places Data,"* ASONAM 2024, LNCS vol. 15212, Springer. https://doi.org/10.1007/978-3-031-78538-2_25 |
| Google Places category taxonomy (for provenance/reference) | https://developers.google.com/maps/documentation/places/web-service/supported_types |

## Level 1 — Spatial scene profiles (`urban_scenes_*.parquet`)

One row per (geographic unit, year), 2015–2021. Columns:

| Variable | Description |
|---|---|
| `geo_id` | Spatial-unit identifier: H3 cell string (r6/r7/r8), ZCTA code, or 11-digit Census tract FIPS |
| `year` | Reference year (2015–2021) |
| `Charisma`, `Corporateness`, `Egalitarian`, `Ethnicity`, `Exhibitionism`, `Formality`, `Glamour`, `Locality`, `Neighborliness`, `Rationality`, `Self-Expression`, `State`, `Tradition`, `Transgression`, `Utilitarian` | Mean Scenes Theory dimension score across establishments active in that geo × year |
| `n_venues` | Number of establishments active in that geo × year (venue counted as active iff `first_review_year <= year <= last_review_year`) |
| `n_categories` | Number of distinct Google Places categories observed among those active establishments |
| `scene_valid` | `n_venues >= N*`, where N* is determined empirically by `09_validate_spatial_stability.py` (currently N\*=10 on the real corpus — see caveat below) rather than assumed |

Row counts (real corpus, all years pooled):

| File | Geo × year rows | Distinct cells | `scene_valid` rows | Size |
|---|---:|---:|---:|---:|
| `urban_scenes_h3_r6.parquet` | 611,406 | 108,379 | 181,672 | 38 MB |
| `urban_scenes_h3_r7.parquet` | 1,640,520 | 304,842 | 358,535 | 89 MB |
| `urban_scenes_h3_r8.parquet` | 3,757,005 | 697,124 | 615,679 | 172 MB |
| `urban_scenes_zcta.parquet` | 213,901 | 32,090 | 142,735 | 20 MB |
| `urban_scenes_tract.parquet` | 580,770 | 83,554 | 476,655 | 59 MB |

**Suppression threshold caveat**: cosine similarity between a bootstrap
subsample's mean scene vector and its cell's full-sample mean saturates
above 0.999 even at N=10 (scene vectors share a dominant baseline direction
across venues, which cosine similarity is lenient toward). L2 distance to
the full-sample mean is a more informative diagnostic and decreases
steadily from a median of ~0.41 at N=10 to ~0.05 at N=200 (see
`results/files/09_spatial_stability_bootstrap_real.csv`). N\*=10 should
therefore be read as a conservative floor, not proof that 10-venue cells are
fully reliable — treat `scene_valid` as a minimum filter, and consult the
bootstrap curve directly for any analysis sensitive to small-N noise.

## Dataset E — Category-to-scene mapping (`data/raw/*/category_scene_mapping.csv`)

`category` (Google Places category string) → 15 scene-dimension scores.
Contains category *labels* and derived scores only — no establishment
records, coordinates, or reviews — and is released alongside the aggregated
datasets under the same CC-BY-4.0 license (see `data/LICENSE`). The real
mapping table (4,569 categories) lives outside this repository; see
*Data Availability*.

## Data Availability

**Open** (this repository + companion data-repository deposit):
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
released datasets in this directory are CC-BY-4.0 (`LICENSE`).
