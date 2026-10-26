# Pipeline

Scripts run in numeric order and all accept `--source {toy,real}`. `./run_toy.sh` runs steps 00-10 on the synthetic toy source.

| Script | Step |
|---|---|
| `00_generate_toy_sample.py` | Generate the synthetic input |
| `01_prepare_geographies.py` | Assign ZCTA, tract, county, CBSA and state to each venue |
| `02_clean_categories.py` | Drop generic labels, explode categories |
| `03_map_scenes.py` | Attach 15-dimension scene vectors to categories |
| `04_compute_venue_scenes.py` | One profile and active-year window per venue |
| `05`-`07_aggregate_*.py` | Aggregate by H3 (r6, r7, r8), ZCTA and tract, by year |
| `08`-`10_validate_*.py` | Mapping, spatial-stability and temporal-stability validation |
| `11`-`13_*.py` | Mapping-robustness analyses |

## Real source

`--source real` needs the external source corpus. Point the pipeline at it with `CULTURAL_SCENES_POIS`, `CULTURAL_SCENES_REVIEWS` and `CULTURAL_SCENES_MAPPING` (see `.env.example`); missing inputs raise an error naming the variable.

Geography is assigned by a point-in-polygon join against 2025 TIGER/Line boundaries (DuckDB `spatial`). About 1.1 GB of boundary files are downloaded once into `data/external/tiger2025/` (override with `CULTURAL_SCENES_TIGER_DIR`). State and county codes come from the matched tract GEOID, which also covers Connecticut's planning regions. `--geography upstream` trusts geography columns already in the source file, which is the default for the toy source.

H3 aggregation uses the DuckDB `h3` community extension, installed on first use. For offline runs set `CULTURAL_SCENES_H3_EXTENSION_PATH`. Release versions: DuckDB 1.5.5, h3 extension 1.5.5.
