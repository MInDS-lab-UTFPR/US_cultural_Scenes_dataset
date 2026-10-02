# U.S. Cultural Scenes 

**A nationwide dataset describing the cultural character expressed by local amenities across the United States, 2015–2021.**

The dataset translates the mix of places around us—restaurants, shops, cultural venues, services, institutions, and other amenities—into **15 dimensions of cultural meaning** from Scenes Theory. The results are available for H3 hexagons, ZIP Code Tabulation Areas (ZCTAs), and Census tracts.

> **Important:** these data describe the cultural signals expressed by an area's **amenity environment**. They do **not** measure the values, identities, ethnicity, or preferences of the people who live there.

**[⬇ Download the data](#download-the-data)** · **[📖 Understand the variables](#understanding-the-15-scenes-dimensions)** · **[🗺 Interactive map — planned](#explore-the-atlas)** · **[🔬 Reproduce the pipeline](#for-researchers-and-developers)**

> **Pre-release note.** The real release files are currently being prepared for deposit in a versioned data repository. Replace the download/DOI placeholders below before the public release. The GitHub repository currently contains a fully synthetic toy dataset that can be used to test the pipeline.

---

## At a glance

- **Coverage:** all 50 U.S. states and the District of Columbia
- **Years:** 2015–2021
- **Source corpus:** approximately 5 million Google Places establishments; reviews are used to estimate when venues were active but are not redistributed
- **Cultural indicators:** 15 Scenes Theory dimensions
- **Geographies:** H3 resolutions 6, 7, and 8; ZCTAs; Census tracts
- **Quality information:** number of venues (`n_venues`) and number of categories (`n_categories`)
- **Open release:** aggregated scene datasets and the category-to-scene mapping; no individual establishment records, review text, or user identifiers are redistributed

---

## What is this dataset?

Neighborhoods are often described using demographic and economic statistics. This atlas adds another layer: **the cultural meanings communicated by the amenities located in a place**.

For example, different combinations of venues can make an area more strongly associated with dimensions such as **Glamour**, **Neighborliness**, **Tradition**, **Self-Expression**, **Locality**, or **Corporateness**. The atlas converts Google Places amenity categories into 15 such dimensions and summarizes them by place and year.

The dataset is intended as a reusable measurement resource rather than a ranking of “good” or “bad” neighborhoods. A high score on one dimension is not inherently better than a low score, and a place can score highly on several dimensions at the same time.

---

## What is a “scene”?

In Scenes Theory, a *scene* is the cultural atmosphere or style expressed by a combination of local amenities and activities. The framework asks questions such as:

- Does a place signal **glamour** or **ordinariness**?
- Does it emphasize **neighborly interaction** or social distance?
- Does it draw legitimacy from **tradition**, **individual self-expression**, **charisma**, **equality**, or practical usefulness?
- Does it express authenticity through **local roots**, **ethnic traditions**, **national/state institutions**, **corporate brands**, or **rational expertise**?

The atlas does not assign every area to a single scene type. Instead, each area receives a **15-dimensional profile**, allowing multiple cultural qualities to coexist.

For the theoretical foundations, see Silver & Clark (2016), *Scenescapes: How Qualities of Place Shape Social Life*.

---

## What can I do with it?

You can use the atlas to:

- compare cultural profiles across neighborhoods, cities, or regions;
- map individual cultural dimensions across the United States;
- examine how amenity-based cultural profiles changed between 2015 and 2021;
- join scene indicators to Census, mobility, economic, public-health, or other spatial data;
- study associations between local amenities, cultural style, mobility, development, and other urban outcomes; or
- use the category-to-scene mapping in other amenity datasets.

The data should **not** be used to infer the beliefs, identity, ethnicity, or preferences of individual residents.

---

## Which file should I use?

If you are unsure, **start with the ZCTA product**. It is easier to recognize and join to other public datasets than H3 cells.

| I want to… | Recommended product | Why |
|---|---|---|
| Open an easy starter dataset in Excel | **ZCTA, latest year** | Familiar geography and manageable size |
| Analyze all years with a familiar geography | **ZCTA, 2015–2021** | Good general-purpose starting point |
| Join directly to detailed Census data | **Census tract** | Uses 11-digit tract FIPS identifiers |
| Compare places using a uniform spatial grid | **H3 resolution 7** | Good balance between spatial detail and venue count |
| Use broader spatial areas / improve local sample size | **H3 resolution 6** | Coarser cells |
| Study fine-grained local variation | **H3 resolution 8** | Finest released H3 product; many cells have few venues |
| Reuse the cultural mapping with my own POI data | **Category-to-scene mapping** | Google category → 15-dimensional scene vector |

**ZCTA note:** ZIP Code Tabulation Areas are Census Bureau statistical areas and are not exactly the same thing as USPS ZIP codes.

**H3 note:** H3 is a global hexagonal indexing system. Resolution 6 is coarser than 7, and 7 is coarser than 8.

---

## Download the data

### I just want the data

**Recommended starter downloads**

- **[ZCTA 2021 — Excel (.xlsx)](DATA_DOWNLOAD_URL)** — recommended for first-time/non-technical users
- **[ZCTA 2021 — CSV (.csv)](DATA_DOWNLOAD_URL)**
- **[Full ZCTA panel, 2015–2021 — Parquet](DATA_DOWNLOAD_URL)**

### Full research release

| File | Geography | Rows | Distinct areas | Years |
|---|---:|---:|---:|---:|
| `urban_scenes_h3_r6.parquet` | H3 resolution 6 | 611,406 | 108,379 | 2015–2021 |
| `urban_scenes_h3_r7.parquet` | H3 resolution 7 | 1,640,520 | 304,842 | 2015–2021 |
| `urban_scenes_h3_r8.parquet` | H3 resolution 8 | 3,757,005 | 697,124 | 2015–2021 |
| `urban_scenes_zcta.parquet` | ZCTA | 213,901 | 32,090 | 2015–2021 |
| `urban_scenes_tract.parquet` | Census tract | 580,770 | 83,554 | 2015–2021 |
| `category_scene_mapping.csv` | Google Places categories | 4,569 categories | — | — |

**[Download the complete versioned release](DATA_DOI_URL)**

The GitHub repository contains code and a synthetic toy dataset. The real source-level Google Places establishment and review records are **not** redistributed.

---

## What does one row mean?

In each `urban_scenes_*` file, one row represents:

> **one geographic area × one year**

For example, a ZCTA row for 2021 contains:

- the ZCTA identifier (`geo_id`);
- the year (`year`);
- 15 cultural-scene scores;
- the number of active venues used to estimate those scores (`n_venues`);
- the number of distinct Google Places categories represented (`n_categories`).

A geographic area with no venue considered active in a given year has no row for that year.

---

## How should I interpret the scores?

The Scenes coding framework uses a **1–5 scale** for each cultural dimension:

- **1–2:** the amenity tends to oppose or weakly express that dimension;
- **3:** approximately neutral;
- **4–5:** the amenity tends to affirm or strongly express that dimension.

The atlas averages these category-level scores first within venues and then across the venues active in a geographic area and year. Geographic scene scores therefore remain on the same general **1–5 scale**.

### Example of interpretation

Suppose an area has:

- `Glamour = 4.1`
- `Neighborliness = 3.6`
- `Corporateness = 2.4`

A plain-language interpretation would be:

> The area's observed amenity mix expresses relatively strong glamorous and neighborly cultural signals, while expressing a weaker corporate-oriented signal.

This **does not** mean that 4.1/5 residents are glamorous, that 82% of the population values glamour, or that residents themselves have these characteristics. The score refers to the **amenity environment**.

### Important score cautions

- Scores are **not percentages**.
- Scores are **not resident survey responses**.
- Scores are **not z-scores**, unless a separately documented standardized product is created.
- Differences should be interpreted comparatively and with attention to `n_venues`.
- A difference of, for example, 0.2 does not automatically imply a substantively large difference.


---

## Understanding the 15 Scenes dimensions

The 15 indicators are organized into three broad domains in Scenes Theory.

### Theatricality — styles of seeing and being seen

| Dimension | Plain-language meaning |
|---|---|
| `Glamour` | Dazzling, prestigious, stylish, or seductive forms of display |
| `Neighborliness` | Warm, intimate, face-to-face community interaction |
| `Transgression` | Challenging conventional styles, behavior, or appearance |
| `Formality` | Ritualized, rule-governed, or ceremonial presentation |
| `Exhibitionism` | Self-display and being noticed or observed by others |

### Authenticity — what is treated as genuine or “the real thing”

| Dimension | Plain-language meaning |
|---|---|
| `Locality` | Rootedness in a particular local place |
| `Ethnicity` | Cultural authenticity associated with ethnic traditions and practices |
| `State` | Authenticity associated with nation/state institutions, symbols, or identity — **not a U.S. state code** |
| `Corporateness` | Authenticity associated with large organizations, recognizable brands, or standardized corporate forms |
| `Rationality` | Reason, knowledge, expertise, or intellectual activity as a source of authenticity |

### Legitimacy — what provides a basis for judging actions as appropriate or worthwhile

| Dimension | Plain-language meaning |
|---|---|
| `Tradition` | Authority grounded in established customs and the past |
| `Self-Expression` | Originality, creativity, and doing things in one's own way |
| `Charisma` | Authority associated with exceptional leaders, stars, or admired figures |
| `Egalitarian` | Equal respect, reciprocity, and universal treatment |
| `Utilitarian` | Practical usefulness, efficiency, and goal-oriented action |

These descriptions are short guides, not substitutes for the full theoretical definitions. See **[`docs/CODEBOOK.md`](docs/CODEBOOK.md)** for definitions, examples, provenance, and interpretation notes for every variable.

---

## Data dictionary

All five spatial products share the same core variables:

| Variable | Meaning |
|---|---|
| `geo_id` | H3 cell ID, ZCTA code, or 11-digit Census tract FIPS, depending on the file |
| `year` | Reference year, 2015–2021 |
| 15 Scenes dimensions | Mean cultural-scene score across venues considered active in that geography-year |
| `n_venues` | Number of active venues contributing to the row |
| `n_categories` | Number of distinct Google Places categories observed among those venues |

For non-technical users, see **[`docs/CODEBOOK.md`](docs/CODEBOOK.md)**. For technical provenance and pipeline details, see **[`data/README.md`](data/README.md)**.

---

## Data quality: using `n_venues`

Small geographic areas can have too few venues to support a stable scene estimate. The release therefore includes `n_venues` (the number of venues behind each estimate) as the primary quality variable. No pass/fail flag is released: any single cutoff would imply a reliability guarantee that the validation does not support.

In the bootstrap validation, the median L2 distance between a subsample mean and the full-cell mean falls from about 0.41 at N = 10 venues to about 0.05 at N = 200. Estimates become steadily more stable as `n_venues` increases.

For most first-time analyses, we recommend:

1. choosing an explicit `n_venues` threshold appropriate to your tolerance for noise (and reporting it); and
2. retaining `n_venues` in the analysis so that low-coverage areas remain visible.

The bootstrap results in `results/files/09_spatial_stability_bootstrap_real.csv`.

---

## How was the dataset created?

In plain language:

1. **Start with Google Places venues and categories.** Generic labels such as `point_of_interest` and `establishment` are removed.
2. **Translate categories into cultural dimensions.** A semantic-mapping procedure based on Sentence-BERT transfers Scenes Theory scores from a coded seed catalog through Yelp categories to Google Places categories.
3. **Build one cultural profile per venue.** If a venue has multiple categories, their scene vectors are averaged.
4. **Estimate when each venue was active.** The first and last observed review years are used as a proxy for the venue's active period.
5. **Aggregate venues by place and year.** Venue profiles are averaged within H3 cells, ZCTAs, and Census tracts for every year from 2015 through 2021.
6. **Attach quality information.** Each row reports venue and category counts.

**Methodology in one line:**

> Google Places categories → semantic transfer to 15 Scenes dimensions → venue-level scene profile → geography × year aggregation → venue/category counts

For the technical details, see the Data Descriptor manuscript and `data/README.md`.

---

## What this dataset does *not* represent

Please keep these limitations in mind:

- **Not resident culture.** The indicators describe the observed amenity environment, not the beliefs or identities of residents.
- **Not a census of businesses.** Google Places coverage varies geographically and by type of establishment.
- **Formal/digitally visible amenities are better represented.** Informal or undocumented cultural activity may be missing.
- **Venue activity dates are approximate.** First and last review years are proxies for opening and closing years.
- **Small-area estimates are noisier.** Always inspect `n_venues`.
- **Administrative boundaries matter.** ZCTAs and Census tracts are not natural neighborhoods, and the Modifiable Areal Unit Problem (MAUP) applies.
- **Longitudinal administrative comparisons require care.** Boundary changes are not reconciled across the 2015–2021 period in the current release.
- **Associations are not causal effects.** The dataset can support comparative and statistical analysis but does not by itself establish why cultural profiles differ.

---

## Explore the atlas

**Interactive map: planned. We could decide to not do it**

The public explorer should eventually let users:

- search for a place (area, never specific locations);
- choose one of the 15 dimensions;
- view scores on a map;
- click an area to see its complete scene profile, `n_venues`, and quality flag;
- compare an area's score with the national distribution; and
- download the selected data.

Until the explorer is available, provide at least one static example map or screenshot in this README so visitors can immediately see what the atlas looks like.

---

## For researchers and developers

The repository contains a fully synthetic, no-Google-content toy dataset that exercises the same code path as the real corpus.

### Setup

```bash
conda env create -f environment.yml
conda activate cultural-scenes-atlas
# or
pip install -r requirements.txt
```

### Run the synthetic example

```bash
cd src
python 00_generate_toy_sample.py
python 01_prepare_geographies.py --source toy
python 02_clean_categories.py --source toy
python 03_map_scenes.py --source toy
python 04_compute_venue_scenes.py --source toy
python 05_aggregate_h3.py --source toy
python 06_aggregate_zcta.py --source toy
python 07_aggregate_tract.py --source toy
python 08_validate_mapping.py --source toy
python 09_validate_spatial_stability.py --source toy
python 10_validate_temporal_stability.py --source toy
```

Use `--source real` only if you have legitimate local access to the required external source corpus and have pointed the pipeline at it with environment variables (no code edits needed):

```bash
export CULTURAL_SCENES_POIS=/path/to/gplaces_pois.parquet
export CULTURAL_SCENES_REVIEWS=/path/to/reviews.duckdb
export CULTURAL_SCENES_MAPPING=/path/to/category_scene_mapping.csv
```

(see `.env.example`). Missing inputs raise an error naming the variable to set.

### Geography assignment (TIGER/Line)

For `--source real`, `src/01_prepare_geographies.py` assigns each venue's ZCTA, Census tract, county, CBSA and state by a point-in-polygon join of its coordinates against **2025 TIGER/Line** boundaries (`src/geography.py`, DuckDB `spatial` extension). The ~1.1 GB of boundary files are downloaded once from census.gov into `data/external/tiger2025/` (override with `CULTURAL_SCENES_TIGER_DIR`; gitignored). State and county codes come from the matched tract's GEOID, which also covers Connecticut's county-equivalent planning regions. Use `--geography upstream` to instead trust geography columns already present in the source file (the default for the synthetic toy source, whose coordinates are not real). Agreement with any pre-existing columns is written to `results/files/01_geography_agreement_real.csv`.

### DuckDB H3 extension

The pipeline uses the DuckDB **h3 community extension**, installed from the DuckDB community repository on first use (network required once). For offline runs, set `CULTURAL_SCENES_H3_EXTENSION_PATH` to a pre-downloaded `h3.duckdb_extension`. Versions used for the release: DuckDB 1.5.5, h3 extension v1.5.5 (`utils.environment_versions()` reports them; re-check at deposit).

---

## Repository structure

```text
data_paper/
├── README.md                     # Start here
├── CITATION.cff                  # Citation metadata
├── LICENSE                       # MIT license for code
├── environment.yml / requirements.txt
├── data/
│   ├── README.md                 # Technical data provenance
│   ├── LICENSE                   # CC BY 4.0 for released data
│   ├── nghis/                    # NHGIS population extract notes (zip not distributed)
│   ├── raw/toy/                  # Fully synthetic input sample
│   └── processed/toy/            # Outputs generated from the toy sample
├── docs/
│   └── CODEBOOK.md               # Human-readable variable/dimension guide
├── src/                           # Reproducible processing pipeline
├── notebooks/                     # Exploratory notebooks (figure code being ported to src/)
└── results/
    ├── files/                     # Technical-validation summaries
    └── figures/                   # Validation figures
```

The full real dataset should be distributed through the versioned DOI deposit rather than committed directly to GitHub.

---

## Citation

### Dataset / Data Descriptor

If you use these datasets, please cite the companion paper:

> Santos, G. H., Gubert, F. R., Silver, D., Clark, T. N., Silva, T. H. (2026). *Spatiotemporal cultural scene indicators for the United States from Google Places data*. DATA REPOSITORY. DOI: **DATA_DOI**.

and the underlying scene-mapping methodology: 

Gubert, F. R., Santos, G. H., Delgado, M., Silver, D., & Silva, T. H. (2025). “Culture Fingerprint: Identification of Culturally Similar Urban Areas Using Google Places Data.” In *Social Networks Analysis and Mining, ASONAM 2024*, LNCS 15212. Springer. https://doi.org/10.1007/978-3-031-78538-2_25

### Scenes Theory

Silver, D. & Clark, T. N. (2016). *Scenescapes: How Qualities of Place Shape Social Life*. University of Chicago Press.

The neighborhood-mobility paper that previously used a subset of this methodology can be listed under **Related research**, rather than serving as the primary dataset citation once the Data Descriptor is released.

---

## Versioning

Please cite the exact version of the dataset you used.

- Current release: `v1.0.0` **[placeholder]**
- Dataset DOI: **DATA_DOI**

---

## License

- **Code:** MIT (`LICENSE`)
- **Released derived datasets:** CC BY 4.0 (`data/LICENSE`)

The underlying source-level Google Places establishment and review records are not redistributed.

---

## Questions and contact

If you find an issue with the data or documentation, please open a GitHub Issue.

For research questions, contact: gustavohenriquesantos@alunos.utfpr.edu.br

