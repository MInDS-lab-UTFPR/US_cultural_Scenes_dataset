# Notebooks

Analyses and figures for the technical validation. They read the processed data and the result tables produced by the scripts in [`../src/`](../src/) and write their figures to [`../results/figures/`](../results/figures/) (see the README there). Most notebooks have a `SOURCE` setting at the top, `"real"` or `"toy"` (notebook 06's Loop word-cloud figure reads the real data only); the figures in the repository come from `"real"`.

The real data are not in this repository (see the main README). With `SOURCE = "toy"` the notebooks run on the synthetic sample, but the toy numbers carry no meaning.

| Notebook | Question | Needs (steps) |
|---|---|---|
| `01_geographic_coverage` | Where are the venues, and how do venue counts relate to population? | 01, plus the NHGIS population extract in `data/nghis/` and the Census boundary files |
| `02_nyc_poi_geography` | How do H3 cells, ZCTAs and tracts compare in size? A map of New York City | 01, plus the Census boundary files |
| `03_temporal_coverage` | How many venues are active per state and year, and how stable are scores from year to year? | 01, 04, 05 |
| `04_spatial_sensitivity` | Do parent H3 cells match their children, and how much do children differ within a parent? | 05 |
| `05_mapping_robustness` | How much does the choice of embedding model change the scores of each category? | 11, 12, 13 |
| `06_loop_resolution_wordclouds` | What categories characterize the central Chicago Loop at H3 resolutions 6, 7 and 8? | 01, 02, 04 |
| `06_spatial_model_sensitivity` | How much do the embedding models change the scores of places in the City of Chicago? | 11, 14 |
| `07_spatial_model_sensitivity_global` | The same question for every area in the dataset | 11, 14 |

The two notebooks numbered `06` are different analyses; the second one continues notebook 05 and is followed by 07.

## Running them

1. Use the project environment: from the repository root, `conda env create -f environment.yml` (or `pip install -r requirements.txt`). It is the same for the pipeline, the notebooks and steps 11-14.
2. Run the pipeline steps listed above for the source you choose; see [`../src/README.md`](../src/README.md).
3. Start Jupyter from the repository root or from `notebooks/`; the notebooks find the project root themselves.
4. Maps in notebooks 02 and 06 (word clouds) draw a basemap and need internet access. Notebook 02 reads a map-tile key from a `.env` file at the repository root (see its first cells). The word-cloud maps still render without the basemap when it cannot be loaded.
5. Notebooks 06 (model sensitivity) and 07 read the 2025 TIGER/Line boundary files in `data/external/tiger2025/` and the City of Chicago community-area boundaries, which notebook 06 downloads once to `data/external/chicago/`.

## Notes

- Outputs are stored in most notebooks (01, 02 and 04 are saved without outputs), so opening one shows its results without rerunning it. They are large for the map notebooks; clear outputs before committing changes if the file size matters.
- The numbers quoted in the manuscript come from the result tables in [`../results/files/`](../results/files/); the notebooks only read and plot them.
- The `06` and `07` model-sensitivity notebooks quote category names and counts from the real data. They show Google Places categories, not venue names.
