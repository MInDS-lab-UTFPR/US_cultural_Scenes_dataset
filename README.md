# U.S. Cultural Scenes Database

[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC%20BY%204.0-lightgrey.svg)](data/LICENSE)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![Status: pre-release](https://img.shields.io/badge/status-pre--release-orange.svg)](#status)

Venue-based scores on the 15 dimensions of Scenes Theory (Silver & Clark, 2016) for U.S. areas, 2015–2021, computed from about 5 million Google Places establishments. Each score summarizes the venues in an area and year; it is not a measurement of the people who live there.

![Neighborliness across U.S. ZIP code areas, 2021](docs/img/atlas-neighborliness-2021.jpg)

*Neighborliness by ZCTA, 2021, in seven quantile classes. Map from the atlas in [`website/`](website/).*

[Data](#data) · [Schema](#schema) · [Quickstart](#quickstart) · [Method](#method) · [Limitations](#limitations) · [Citation](#citation) · [Reproduce](#reproduce) · [License](#license)

## Status

The repository contains the processing code, a synthetic toy dataset (`data/processed/toy/`) and the validation summaries in `results/`. The toy files use the release filenames, schema and column order, so the code and Quickstart run end to end on them. The files listed under [Data](#data) are the full release; they are not in this repository and are being prepared for deposit in a versioned data repository. Its DOI and download links will be added here and to `CITATION.cff`.

## Data

Coverage is the 50 states and the District of Columbia, 2015–2021. One row is one area in one year; an area with no active venue in a year has no row for that year.

| File | Geography | Rows | Areas | Use when |
|---|---|---:|---:|---|
| `urban_scenes_zcta.parquet` | ZIP Code Tabulation Area | 213,871 | 32,083 | Default choice; joins to ACS and other ZCTA-keyed data |
| `urban_scenes_tract.parquet` | Census tract | 585,498 | 84,132 | Census joins by 11-digit FIPS |
| `urban_scenes_h3_r6.parquet` | H3 res. 6, about 36 km² | 608,799 | 107,684 | Uniform grid, larger samples per cell |
| `urban_scenes_h3_r7.parquet` | H3 res. 7, about 5 km² | 1,637,718 | 304,101 | Uniform grid, intermediate detail |
| `urban_scenes_h3_r8.parquet` | H3 res. 8, about 0.7 km² | 3,754,121 | 696,365 | Fine detail; many cells have few venues |
| `category_scene_mapping.csv` | 4,569 Google Places categories | 4,569 | n/a | Scoring your own place data (`category` plus the 15 dimension columns) |

ZCTAs are Census statistical areas, which differ from USPS ZIP codes. All years use the same 2025 TIGER/Line boundaries, so a ZCTA's geometry does not change across years. Files carry no geometry; boundaries are available from the Census Bureau. The number of ZCTAs with data rises to 2019 and then declines, so compare years with care.

| Year | 2015 | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 |
|---|---:|---:|---:|---:|---:|---:|---:|
| ZCTAs with data | 27,415 | 29,477 | 31,007 | 31,569 | 31,798 | 31,571 | 31,034 |

![Geographic coverage of Google Places venues](docs/img/01_geographic_coverage_real.png)

*Coverage. (a) Venues per H3 resolution-6 cell. (b) Cumulative distribution of venues per cell. (c) Venues against ACS population (2017–21) for tracts, ZCTAs and counties.*

## Schema

All area files share one schema, with columns in this order: `geo_id` (string; ZCTA code, 11-digit tract FIPS or H3 index), `year` (int), the 15 scores (float, alphabetical by name; the table below groups them instead), `n_venues` and `n_categories`. The scores fall into three groups of Scenes Theory.

| Group | Dimensions |
|---|---|
| Theatricality | `Glamour`, `Neighborliness`, `Transgression`, `Formality`, `Exhibitionism` |
| Authenticity | `Locality`, `Ethnicity`, `State` (the nation-state), `Corporateness`, `Rationality` |
| Legitimacy | `Tradition`, `Self-Expression`, `Charisma`, `Egalitarian`, `Utilitarian` |

`n_venues` (int) is the number of active venues behind the row and `n_categories` (int) the number of distinct Google Places categories among them. A venue can carry several categories, so `n_categories` can exceed `n_venues`.

Scores use the original 1–5 framework, where 3 is neutral. Pooled over the 15 dimensions in the ZCTA panel, they have mean 3.00 and standard deviation 0.21, so 0.2 is about one standard deviation. `Self-Expression` contains a hyphen; use `df["Self-Expression"]`. Definitions are in [`docs/CODEBOOK.md`](docs/CODEBOOK.md) and provenance in [`data/README.md`](data/README.md).

A real ZCTA record, abbreviated:

| geo_id | year | Charisma | Glamour | Neighborliness | … | n_venues | n_categories |
|---|---|---:|---:|---:|---|---:|---:|
| 28722 | 2016 | 3.08 | 2.91 | 3.07 | … | 73 | 146 |

## Quickstart

```python
import pandas as pd

df = pd.read_parquet("data/processed/toy/urban_scenes_zcta.parquet")  # toy file: output is synthetic; use the released file once available
df = df[(df.year == 2021) & (df.n_venues >= 50)]
print(df.nlargest(5, "Neighborliness")[["geo_id", "Neighborliness", "n_venues"]])
```

Filter on `n_venues`: the median ZCTA-year rests on 26 venues, and the `>= 50` filter above keeps about 40% of ZCTA-years. Sampling error against venue count is tabulated in [`docs/RELIABILITY.md`](docs/RELIABILITY.md). The release sets no cutoff.

## Method

![Pipeline from Google Places venues to yearly area aggregates](docs/img/data_release_diagram.png)

![Mapping of Google Places categories to Scenes dimensions](docs/img/mapping_process.png)

*Top: the full pipeline. Bottom: the category mapping, steps 1–3 below.*

1. Remove generic Google Places labels such as `point_of_interest`.
2. Transfer Scenes scores from Yelp categories, which carry coded Scenes scores, to Google Places categories by Sentence-BERT (`all-MiniLM-L6-v2`) similarity of category names. Matching details are in Gubert et al. (2025) and in [`data/README.md`](data/README.md).
3. Average the scene vectors of a venue's categories into one 15-dimensional profile.
4. Mark a venue active from its first to its last observed review year, inclusive.
5. Average the profiles of active venues, unweighted, within each area and year.

## Limitations

Google Places coverage varies by region and venue type, informal activity is under-represented, and venues that closed before collection are absent. First and last review years only approximate opening and closing. Category scores come from name-based matching and carry mapping error. ZCTAs, tracts and H3 cells are not natural neighborhoods. The data support comparison and association, not causal claims.

![Year-to-year change in scene scores](docs/img/03_mean_scene_change_h3_r6_real.png)

*Temporal stability. (a) Mean Euclidean distance between consecutive yearly scene vectors per H3 resolution-6 cell. (b) Active venues per state, 2015–2021. (c) Change against venues per cell: cells with few venues change most.*

## Citation

```bibtex
@unpublished{santos2026scenes,
  title  = {Spatiotemporal cultural scene indicators for the United States from Google Places data},
  author = {Santos, Gustavo H. and Gubert, Fernanda R. and Silver, Daniel and Clark, Terry N. and Silva, Thiago H.},
  year   = {2026},
  note   = {Manuscript in preparation}
}
```

The category mapping follows:

```bibtex
@inproceedings{gubert2025culture,
  title     = {Culture Fingerprint: Identification of Culturally Similar Urban Areas Using Google Places Data},
  author    = {Gubert, Fernanda R. and Santos, Gustavo H. and Delgado, Mauro and Silver, Daniel and Silva, Thiago H.},
  booktitle = {Social Networks Analysis and Mining (ASONAM 2024)},
  series    = {LNCS},
  volume    = {15212},
  publisher = {Springer},
  year      = {2025},
  doi       = {10.1007/978-3-031-78538-2_25}
}
```

Cite the exact dataset version once a DOI is assigned.

## Reproduce

```bash
conda env create -f environment.yml && conda activate cultural-scenes-atlas   # or: pip install -r requirements.txt (pandas, pyarrow, duckdb, ...)
./src/run_toy.sh
```

This runs the full pipeline on the synthetic toy source. Steps, real-source setup and environment notes are in [`src/README.md`](src/README.md).

## Repository layout

```text
├── src/          processing pipeline
├── data/         provenance notes, toy data, data license
├── docs/         codebook, figures
├── results/      validation summaries and figures
├── notebooks/    exploratory analysis
└── website/      interactive atlas
```

## License

Code: MIT ([`LICENSE`](LICENSE)). Released datasets: CC BY 4.0 ([`data/LICENSE`](data/LICENSE)). Source-level Google Places records and review text are not redistributed.

## Acknowledgements

Venue data come from Google Places. Category scores build on the Scenes coding of Silver & Clark (2016).

This study was supported by the Conselho Nacional de Desenvolvimento Científico e Tecnológico (CNPq; processes 314603/2023-9, 441444/2023-7 and 444724/2024-9). This research is also part of INCT TILD-IAR, funded by CNPq (process 408490/2024-1).

## AI assistance

Much of the code, the interactive atlas and its artwork in this repository were produced with AI tools, under the authors' direction: Codex (including its image generation) and Claude. We document this as we document any other method.

**Inputs.** The tools were given the Scenes Theory material: the 15 dimensions and their definitions, the three families (Theatricality, Authenticity, Legitimacy), the *Scenescapes* book (Silver & Clark, 2016) and related papers, and a description of the pipeline (Yelp categories, Google Places categories, venues, ZIP areas).

**Procedure.** The work was iterative and human-directed. The authors described each component; the tools generated candidates; the authors reviewed them, selected what to keep and requested changes, over many rounds.

**What was produced.**
- *Codex:* parts of the pipeline and analysis code, the atlas in `website/`, and, with its image generation, the engraved artwork on the About page (hero, family, card, pipeline, postmark and ornament images in `website/public/art/`).
- *Claude:* the embedding-model sensitivity analyses (steps 11-14, notebooks 05-07) and their figures, and checks of reported numbers against the results files.

**Verification.** The authors reviewed the outputs. The analyses were checked against the released data: the re-run baseline reproduces the released category mapping and the released unit tables, and the scripts stop if it does not. The authors take responsibility for the code, data and text.

## Contact

Open a GitHub issue for problems with the data or documentation. Research questions: gustavohenriquesantos@alunos.utfpr.edu.br
