# Figures

Figures made by the notebooks in [`../../notebooks/`](../../notebooks/), from the tables in [`../files/`](../files/) and the processed data. Each figure is saved as PNG and PDF. The file name starts with the number of the notebook that makes it. The suffix `_real` marks figures made from the real source data; the `02_` maps carry no suffix.

Some of these are used in the manuscript and the repository README; they are marked below. To redraw a figure, run its notebook (see the notebooks README for the environment).

| Figure | Notebook | What it shows |
|---|---|---|
| `01_geographic_coverage_real` | 01 | Venues per H3 resolution-6 cell, the distribution of venues per cell, and venues against population for counties, ZCTAs and tracts. Used in the manuscript and the README |
| `01_geographic_coverage_poi_cdf_real`, `01_geographic_coverage_poi_histogram_real` | 01 | The same distribution of venues per cell, drawn on its own |
| `02_h3_resolution_6`, `_7`, `_8`, `02_zip_code_tabulation_areas_(2020_census)`, `02_census_tracts_(2025_boundaries)` | 02 | New York City divided into each of the five geographic units, to show how they differ in size |
| `03_mean_scene_change_h3_r6_real` | 03 | Year-to-year change of the scores per H3 resolution-6 cell, active venues per state, and change against venues per cell. Used in the manuscript and the README |
| `03_active_pois_by_state_real`, `03_mean_scene_change_vs_poi_count_real` | 03 | Two of its panels drawn on their own |
| `04_h3_spatial_sensitivity_summary_real` | 04 | How a parent H3 cell compares with its child cells (distance between the parent's scores and the mean of its children's). Used in the manuscript |
| `04_h3_aggregation_consistency_real`, `04_h3_within_parent_heterogeneity_real` | 04 | Two of its panels drawn on their own |
| `05_category_distance_ecdf_real` | 05 | How far the scores of each category move when the embedding model changes. Used in the manuscript |
| `06_chicago_distance_maps_real`, `06_chicago_profile_agreement_maps_real` | 06 (`06_spatial_model_sensitivity`) | Maps of Chicago at five spatial units and five models: how far each unit's scores move, and how much of its profile is kept |
| `06_chicago_cancellation_real` | 06 (`06_spatial_model_sensitivity`) | How much of the change of single venues cancels when venues are averaged into areas |
| `06_chicago_dimension_shift_real` | 06 (`06_spatial_model_sensitivity`) | Which Scenes dimensions shift most in Chicago under each model |
| `06_chicago_example_dimension_maps_real` | 06 (`06_spatial_model_sensitivity`) | One dimension mapped under the released mapping and one alternative model, with their difference |
| `07_unit_distributions_real`, `07_units_by_size_real` | 07 | For the whole dataset: how the changes are distributed over areas, and how they depend on the number of venues per area |
| `07_us_h3_r6_maps_real` | 07 | Maps of the contiguous U.S. showing distance and profile agreement per H3 resolution-6 cell |
| `07_metro_agreement_real` | 07 | The same comparison with each metropolitan area as one unit |
| `07_dimension_shift_real` | 07 | Net and absolute shift per dimension for the whole dataset |
| `07_loop_category_tfidf_resolutions` | `06_loop_resolution_wordclouds` | Word clouds of the venue categories in the central Chicago Loop at H3 resolutions 8, 7 and 6. Used in the manuscript. Despite its `07_` prefix it is made by the word-cloud notebook |

## Notes

- **Large PDFs are not in git.** The vector PDFs of three map figures are several megabytes each and are left out of the repository (`06_chicago_distance_maps_real.pdf`, `06_chicago_profile_agreement_maps_real.pdf`, `07_us_h3_r6_maps_real.pdf`). Their PNGs are included; rerun the notebooks to regenerate the PDFs.
- **Figures in the README** are copies in [`../../docs/img/`](../../docs/img/), so the README renders on GitHub.
- **Distances** are Euclidean distances between 15-dimension vectors of scores on the 1-5 scale, unless a caption says otherwise.
