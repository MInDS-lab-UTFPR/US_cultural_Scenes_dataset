# US Cultural Scenes Atlas

Standardized, documented, versioned, openly reusable spatial datasets of
Google-Places-derived cultural "scene" and amenity indicators across the
United States, 2015–2021 — the data-descriptor companion to
*"A Relational Model of Neighborhood Mobility: The Role of Amenities and
Cultural Alignment"* (Silva, Silver, Santos & Delgado, arXiv:2512.11662),
which used subsets of this same methodology for a specific analytical
question. This repository documents the methodology once, completely, and
releases it as a standalone, reusable resource — H3 hexagons as the
canonical spatial unit, with ZCTA and Census-tract convenience products.

This repository is about **measurement quality**, not substantive urban
findings — see `data/README.md` for what these datasets do and do not
represent, and `results/files/` for the technical validation results
(mapping accuracy, spatial-resolution sensitivity, minimum-venue
reliability, temporal stability).

## Repository structure

```
data_paper/
├── data/
│   ├── README.md                 data dictionary, provenance, availability statement
│   ├── LICENSE                    CC-BY-4.0 (data)
│   ├── raw/toy/                   synthetic sample, no Google content (committed)
│   └── processed/
│       ├── toy/                   pipeline run on the toy sample (committed)
│       └── real/                  pipeline run on the real corpus (gitignored; see data/README.md)
├── src/                           numbered pipeline scripts (see below)
├── notebooks/                     visualization only (coverage maps, validation figures)
├── results/
│   ├── figures/
│   └── files/                     validation summary CSVs (mapping coverage, bootstrap
│                                  reliability, resolution/temporal sensitivity, etc.)
├── environment.yml / requirements.txt
└── LICENSE                        MIT (code)
```

## Pipeline

Every script takes `--source {toy,real}` (default `toy`) and reads paths
from `src/config.py`. The toy sample is fully synthetic (no Google content)
and exercises the exact same code path as the real corpus, including the
category-to-scene mapping step.

```bash
cd src
python 00_generate_toy_sample.py          # only needed once, regenerates data/raw/toy/

python 01_prepare_geographies.py    --source toy   # H3 r6/r7/r8 via DuckDB's h3 extension
python 02_clean_categories.py       --source toy   # explode multi-category venues
python 03_map_scenes.py             --source toy   # category -> 15-dim scene join
python 04_compute_venue_scenes.py   --source toy   # venue-level scene vectors + lifecycle
python 05_aggregate_h3.py           --source toy   # -> urban_scenes_h3_r{6,7,8}.parquet
python 06_aggregate_zcta.py         --source toy   # -> urban_scenes_zcta.parquet
python 07_aggregate_tract.py        --source toy   # -> urban_scenes_tract.parquet
python 08_validate_mapping.py       --source toy   # stratified sample for human coding
python 09_validate_spatial_stability.py --source toy  # bootstrap reliability + resolution sensitivity
python 10_validate_temporal_stability.py --source toy # year-over-year persistence
```

Swap `--source toy` for `--source real` to run against the real external
corpus (paths configured in `src/config.py`; not included in this
repository — see `data/README.md`).

H3 is computed entirely via DuckDB's `h3` community extension
(`h3_latlng_to_cell_string`, `h3_cell_to_parent`) rather than a Python H3
library, keeping the whole pipeline DuckDB-native.

## Setup

```bash
conda env create -f environment.yml
conda activate cultural-scenes-atlas
# or: pip install -r requirements.txt
```

## Methodology in one line

Google Places categories → SBERT-based transfer to 15 Scenes Theory
dimensions (Silver & Clark, 2016; Gubert et al., 2025) → venue-level scene
vectors (mean over a venue's categories) → geographic aggregation (H3 /
ZCTA / tract) × year, using first/last review year as an opening/closing
proxy → geographic scene scores with venue counts and quality documentation.

## Citation

If you use these datasets, please cite the companion paper:

```bibtex
@misc{silva2025relationalmodelneighborhoodmobility,
      title={A Relational Model of Neighborhood Mobility: The Role of Amenities and Cultural Alignment},
      author={Thiago H Silva and Daniel Silver and Gustavo Santos and Myriam Delgado},
      year={2025},
      eprint={2512.11662},
      archivePrefix={arXiv},
      primaryClass={cs.SI},
      url={https://arxiv.org/abs/2512.11662},
}
```

and the underlying scene-mapping methodology:

> Gubert, F.R., Santos, G.H., Delgado, M., Silver, D., Silva, T.H. (2025).
> Culture Fingerprint: Identification of Culturally Similar Urban Areas
> Using Google Places Data. In: Social Networks Analysis and Mining,
> ASONAM 2024. LNCS vol. 15212. Springer, Cham.
> https://doi.org/10.1007/978-3-031-78538-2_25

A full Data Descriptor manuscript (`paper.tex`) accompanies this
repository, targeting *Scientific Data*.

## License

Code: MIT (`LICENSE`). Data: CC-BY-4.0 (`data/LICENSE`).
