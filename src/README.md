# Processing pipeline

These scripts turn Google Places venues and their categories into yearly Scenes scores for H3 cells, ZIP code areas (ZCTAs) and census tracts, and run the validation analyses reported in the manuscript. They run in numeric order, and every script accepts `--source {toy,real}`.

```text
venues + reviews ──01 geography──► 02 categories ──03 scene vectors──► 04 venue profiles
                                                                          │
                       05-07 yearly areas (H3, ZCTA, tract) ◄──────────────┘
                                   │
          08-10 validation   11-14 sensitivity to the embedding model
```

- **`toy`** (the default) is a small synthetic sample in `data/raw/toy/` that follows the format of the real data. It contains no Google content, so anyone can run and check the code.
- **`real`** needs the source corpus (see [Real source](#real-source)). Its outputs are written to `data/processed/real/`, which is not tracked by git.

## Quick run on the toy sample

```bash
# from the repository root
conda env create -f environment.yml && conda activate cultural-scenes-atlas
cd src && ./run_toy.sh      # steps 00-10; outputs in data/processed/toy/ and results/
```

Steps 11-14 are not part of `run_toy.sh`; see [Steps 11-14](#steps-11-14-sensitivity-to-the-embedding-model). One environment covers every step and the notebooks.

## Steps

Each script's docstring gives its inputs and outputs in detail. `<proc>` is `data/processed/<source>/`.

| Script | What it does | Main output |
|---|---|---|
| `00_generate_toy_sample.py` | Generates the synthetic input (toy only) | `data/raw/toy/` |
| `01_prepare_geographies.py` | Assigns H3 cells, ZCTA, tract, county, CBSA and state to each venue | `<proc>/01_pois_with_geographies.parquet` |
| `02_clean_categories.py` | Drops generic labels such as `point_of_interest` and puts one category per row | `<proc>/02_poi_categories_long.parquet` |
| `03_map_scenes.py` | Attaches the 15 Scenes scores to each venue-category pair | `<proc>/03_poi_category_scenes.parquet` |
| `04_compute_venue_scenes.py` | One profile per venue (mean over its categories) and its active years | `<proc>/04_venue_scenes.parquet` |
| `04b_diagnose_upstream_agreement.py` | Compares our venue profiles with those shipped in the source file (real only) | `results/files/04b_*` |
| `05_aggregate_h3.py` | Averages active venues per H3 cell (r6, r7, r8) and year | `<proc>/urban_scenes_h3_r{6,7,8}.parquet` |
| `06_aggregate_zcta.py` | The same for ZCTAs | `<proc>/urban_scenes_zcta.parquet` |
| `07_aggregate_tract.py` | The same for census tracts | `<proc>/urban_scenes_tract.parquet` |
| `08_validate_mapping.py` | Draws the sample for human review of the category mapping | `results/files/08_*` |
| `09_validate_spatial_stability.py` | Venue-count reliability (bootstrap) and sensitivity to resolution | `results/files/09_*` |
| `10_validate_temporal_stability.py` | Year-to-year stability of the scores | `results/files/10_*` |
| `11_build_alt_mappings.py` | Redoes the Yelp-to-Google matching with five other embedding models | `<proc>/11_mapping_<model>.parquet` |
| `12_category_distances.py` | How far each category's scores move under each model | `results/files/12_*` |
| `13_top5_matches_agreement.py` | Whether the models find the same five best Yelp matches | `results/files/13_*` |
| `14_spatial_model_sensitivity.py` | Carries the alternative mappings up to venues and areas and compares them with the released scores | `<proc>/14_unit_agreement_*.parquet`, `results/files/14_*` |
| `15_readme_statistics.py` | Writes the headline ZCTA statistics quoted in the main README (score spread, `>= 50` share, year-to-year change) | `results/files/15_readme_statistics_*.csv` |

A venue counts as active in year Y when its first review year is at most Y and its last review year is at least Y. Review dates only approximate when a venue opened and closed.

Plots made from these outputs are produced by the notebooks; see [`../notebooks/README.md`](../notebooks/README.md) and [`../results/figures/README.md`](../results/figures/README.md).

## Helper modules

| Module | Content |
|---|---|
| `config.py` | Paths, the list of 15 dimensions, years, H3 resolutions, the embedding models compared and the GPU setting |
| `utils.py` | DuckDB connection (with the H3 extension), the shared SQL for aggregating venues to areas, command-line parser |
| `geography.py` | The point-in-polygon join of venues to TIGER/Line boundaries (step 01) |
| `mapping_robustness.py` | File names and loaders shared by steps 11-14 |
| `spatial_sensitivity.py` | Venue and area vectors under any alternative mapping, and the agreement measures of step 14 |

## Real source

`--source real` needs the external source corpus. Point the pipeline at it with `CULTURAL_SCENES_POIS`, `CULTURAL_SCENES_REVIEWS` and `CULTURAL_SCENES_MAPPING` (see `.env.example` at the repository root). A missing input raises an error that names the variable. The source is the Google Local Reviews (2021) dataset of the UCSD McAuley Lab; its records are not redistributed here.

Geography is assigned by a point-in-polygon join against 2025 TIGER/Line boundaries (DuckDB `spatial`). About 1.1 GB of boundary files are downloaded once into `data/external/tiger2025/` (override with `CULTURAL_SCENES_TIGER_DIR`). State and county codes come from the matched tract code (GEOID), which also covers Connecticut's planning regions. `--geography upstream` trusts the geography columns already in the source file, which is the default for the toy source.

H3 aggregation uses the DuckDB `h3` community extension, installed on first use. For offline runs set `CULTURAL_SCENES_H3_EXTENSION_PATH`. Release versions: DuckDB 1.5.5, h3 extension 1.5.5.

## Steps 11-14: sensitivity to the embedding model

These steps ask how much the released scores would change if a different sentence-embedding model had been used to match Google Places categories to Yelp categories (the released mapping uses `all-MiniLM-L6-v2`).

- **Environment.** The project environment (`environment.yml`, which installs `requirements.txt`) plus `pip install -r requirements-embeddings.txt` (`sentence-transformers` and `torch`, which only step 11 needs; versions as used for the released comparison).
- **Yelp side.** Step 11 needs the Yelp categories with their Scenes scores. Point `CULTURAL_SCENES_YELP` at the file (default `data/external/yelp/yelp_categories_scenes.csv`; provenance in [`data/external/yelp/README.md`](../data/external/yelp/README.md); not redistributed).
- **GPU.** Step 11 uses the first visible GPU, or the CPU if there is none. To restrict it to one device, set `CULTURAL_SCENES_CUDA_DEVICE` to a GPU index or UUID (an empty value forces the CPU); the released comparison used an RTX A6000. Models are downloaded from Hugging Face on first use.
- **Gates.** For the real source, steps 12 and 14 first check that the re-run of the original model reproduces the released category mapping and the released area tables, and stop with an error if it does not (`--allow-baseline-mismatch` overrides this).
- **Order.** Run 11, then 12, 13 and 14 in any order. Step 14 takes `--year` (default 2019) for the venues it treats as active.

```bash
python 11_build_alt_mappings.py --source real
python 12_category_distances.py --source real
python 13_top5_matches_agreement.py --source real
python 14_spatial_model_sensitivity.py --source real
```

## Tests and checks

- Run `./run_toy.sh` after any change to steps 01-10. It should finish without errors on the toy sample.
- The toy mapping is synthetic and not Yelp-derived, so the replication gate of steps 12 and 14 is skipped for it.
- The validation summaries that the manuscript reports are in `../results/files/`, named by step number (for example `10_temporal_stability_zcta_real.csv`).
