<p align="center"><img src="docs/img/header.png" width="440" alt="U.S. Cultural Scenes Dataset"></p>

# U.S. Cultural Scenes dataset

[![Data: CC BY 4.0](https://img.shields.io/badge/data-CC%20BY%204.0-lightgrey.svg)](data/LICENSE)
[![Code: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)
[![DOI](https://img.shields.io/badge/DOI-10.5281%2Fzenodo.23645534-blue.svg)](https://doi.org/10.5281/zenodo.23645534)

*How glamorous, neighborly, local or traditional does a place feel, judged by the kinds of venues found there?*

This dataset scores **U.S. ZIP code areas, census tracts and hexagonal grid cells** on the **15 dimensions of Scenes Theory** (Silver & Clark, 2016), for **each year from 2015 to 2021**, using about **5 million venues** listed on Google Maps (shops, restaurants, churches, schools, offices and so on). Each score describes the *venues* of an area in a year; it says nothing directly about the people who live there.

**Interactive atlas (GitHub Pages): [https://minds-lab-utfpr.github.io/US_cultural_Scenes_dataset/](https://minds-lab-utfpr.github.io/US_cultural_Scenes_dataset/)**

**The full data files are deposited on Zenodo, doi:[10.5281/zenodo.23645534](https://doi.org/10.5281/zenodo.23645534)** (see [Status](#status)); this repository holds the code, a synthetic sample and the validation results.

*Much of the code, the interactive atlas and its artwork, and the wording of this README were produced with AI tools under the authors' direction. See [AI assistance](#ai-assistance).*

![Neighborliness by U.S. state, 2021](docs/img/neighborliness-by-state-2021.jpg)

*Neighborliness, 2021: venue-weighted mean score of each state's active venues (blue = lower, red = higher; classes are centered on the median state, so colors show differences between states, not absolute levels). Alaska and Hawaii are omitted here but shown in the atlas. The same data are explorable at ZIP code scale in the atlas in [`website/`](website/).*

[What the scores mean](#what-the-scores-mean) · [Data](#data) · [Schema](#schema) · [Quickstart](#quickstart) · [Method](#method) · [Validation](#validation) · [Limitations](#limitations) · [Citation](#citation) · [Reproduce](#reproduce) · [License](#license)

## What the scores mean

Scenes Theory starts from the idea that *culture is a system of symbols and meanings expressed in everyday activities and organizations*. A cluster of tattoo parlors and piercing studios suggests a more *transgressive* place; a cluster of elementary schools, community centers and playgrounds suggests a more *neighborly* and *local* one. The theory describes a place by **15 dimensions**, in three groups:

- **Theatricality**: styles of public performance and self-presentation.
- **Authenticity**: the grounds on which places and identities are felt to be genuine or fake.
- **Legitimacy**: the principles by which ways of life are judged right or wrong.

How the scores are built and how to read them:

- **Hand-coded categories.** Researchers on the Scenes project coded *venue categories* (for example "Coffee shop" or "Hotel") by hand from **1 to 5** on each dimension, where **3 means the category says nothing either way**. Most codes are 3 (**78%** in the mapping table; [`results/files/15_readme_statistics_real.csv`](results/files/15_readme_statistics_real.csv)).
- **Place scores are averages.** A place's score on a dimension is the *average over its venues*, so place scores stay **close to 3**: in ZIP code areas with at least 50 venues, **95% of scores lie between 2.78 and 3.18** (same file).
- **Read scores relatively.** A score means *relatively more or less* glamorous (or neighborly, and so on) *than other places*, not a position on the full 1–5 range.
- **Dimension meanings.** [The table in the Schema section](#schema) says what each dimension means at both ends.

## Status

- **In this repository:** the *processing code*, a *synthetic toy dataset* (`data/processed/toy/`) and the *validation summaries* in `results/`. The toy files use the **release filenames, schema and column order**, so the code and the Quickstart run end to end on them.
- **On Zenodo:** the files listed under [Data](#data) are the **full release**, deposited as the record *U.S. Cultural Scenes dataset* (**version 1.0.0**, published 2026-11-23, doi:[10.5281/zenodo.23645534](https://doi.org/10.5281/zenodo.23645534)). They are not stored in this repository.

## Data

The venues and reviews come from the **Google Local Reviews (2021)** dataset of the UCSD McAuley Lab.

- **Venues:** *4,963,111* in the source; *4,941,894* of them have a Scenes score and review years, and *4,926,489* of those lie in the geographies of the release (the 50 states and the District of Columbia). The geographic-coverage figure of the paper uses a different universe: all *4,947,713* source venues located in the 107,917 occupied H3 resolution-6 cells, whether or not they have review years.
- **Reviews:** through *September 2021*. Stage counts are in [`results/files/15_venue_attrition_real.csv`](results/files/15_venue_attrition_real.csv).
- **Coverage:** the **50 states and the District of Columbia, 2015–2021**.
- **Rows:** one row is *one area in one year*; an area with no active venue in a year has **no row** for that year.

| File | Geography | Rows | Areas | Median venues per row | When to use it |
|---|---|---:|---:|---:|---|
| `urban_scenes_zcta.parquet` | ZIP Code Tabulation Area | 213,871 | 32,083 | 26 | The default. Joins to the American Community Survey and other ZCTA-keyed data |
| `urban_scenes_tract.parquet` | Census tract | 585,498 | 84,132 | 28 | Joins to census data by 11-digit FIPS code |
| `urban_scenes_h3_r6.parquet` | H3 resolution 6, about 36 km² | 608,799 | 107,684 | 3 | A hierarchical, approximately equal-area hexagonal grid; the coarsest released H3 level; most cells still hold few venues |
| `urban_scenes_h3_r7.parquet` | H3 resolution 7, about 5 km² | 1,637,718 | 304,101 | 2 | A hierarchical, approximately equal-area hexagonal grid at intermediate detail |
| `urban_scenes_h3_r8.parquet` | H3 resolution 8, about 0.7 km² | 3,754,121 | 696,365 | 2 | Fine detail; many cells hold only a few venues |
| `category_scene_mapping.csv` | 4,569 Google Places categories | 4,569 | n/a | n/a | Scoring your own place data (`category` plus the 15 dimension columns) |

About the geographies:

- **H3** is a hierarchical hexagonal grid that *does not depend on administrative boundaries*.
- **ZCTAs** are Census Bureau areas that *approximate* ZIP codes but are **not the same as USPS ZIP codes**.
- **Boundaries:** all years use the *same 2025 TIGER/Line boundaries*, so an area's shape does not change across years. The files carry **no geometry**; boundaries are available from the Census Bureau.
- **Codes:** tract and ZCTA codes follow *2020 Census definitions*, and Connecticut tracts use the post-2022 planning-region county codes. ACS and other products on *2010 geography need a crosswalk* before joining.

The number of areas with data **rises until 2019 and then falls**:

- This mostly reflects *how we date venues* (active from first to last review; see [Method](#method)).
- The source data end in **September 2021**, so 2021 covers a shorter window than earlier years.
- **Compare years with care.**

| Year | 2015 | 2016 | 2017 | 2018 | 2019 | 2020 | 2021 |
|---|---:|---:|---:|---:|---:|---:|---:|
| ZCTAs with data | 27,415 | 29,477 | 31,007 | 31,569 | 31,798 | 31,571 | 31,034 |

![Geographic coverage of Google Places venues](docs/img/01_geographic_coverage_real.png)

*Coverage. (a) Venues per H3 resolution-6 cell. (b) Cumulative distribution of venues per cell. (c) Venues against ACS population (2017–21) for tracts, ZCTAs and counties.*

## Schema

All area files have the same columns, in this order:

- `geo_id` (string): the ZCTA code, the 11-digit tract FIPS code, or the H3 cell index.
- `year` (integer).
- The 15 scores (float), listed alphabetically in the files and grouped by theory domain below.
- `n_venues` (integer): the number of active venues behind the row.
- `n_categories` (integer): the number of distinct Google Places categories among them. It can exceed `n_venues` only through the several categories of a venue, and in practice is limited by category diversity.

About the scores:

- **Scale.** Scores use the *original 1–5 framework*, where **3 is the middle**, but most lie close to 3 (see above).
- **Spread.** Across ZIP code areas with at least 50 venues, the standard deviation of a single dimension, pooled over 2015–2021, is about **0.05** (0.04 to 0.10 depending on the dimension; [`results/files/15_readme_statistics_real.csv`](results/files/15_readme_statistics_real.csv)). *Compare areas against that spread, not against the 1–5 range.*
- **Column name.** `Self-Expression` contains a hyphen; use `df["Self-Expression"]`.

| Group | Dimension | What it emphasizes | Lower scores | Higher scores |
|---|---|---|---|---|
| Theatricality | `Glamour` | Style, allure, sophistication, fashion, attractive outward presentation | More ordinary | More glamorous |
| | `Neighborliness` | Interpersonal warmth, familiarity, sociability, community-oriented interaction | More socially distant | More neighborly |
| | `Transgression` | Challenging or departing from conventional styles, behaviors and social expectations | More conventional | More transgressive |
| | `Formality` | Convention, ceremony, rules, regulated modes of appearance and conduct | More informal | More formal |
| | `Exhibitionism` | Visibility, display, performance, attracting the attention of others | More reserved | More exhibitionistic |
| Authenticity | `Locality` | Cultural meanings grounded in a particular place and locally rooted identity | More global or non-local | More locally rooted |
| | `Ethnicity` | Meanings grounded in ethnic heritage, customs, traditions or collective identity | Less ethnically marked | More ethnically marked |
| | `State` | Meanings grounded in state or national institutions, identities, symbols or traditions | Less state-oriented | More state-oriented |
| | `Corporateness` | Formal organizations, established brands, standardized organizational identities | More independent | More corporate |
| | `Rationality` | Reason, knowledge, planning and deliberate choice | Less rationalized | More rationalized |
| Legitimacy | `Tradition` | Inherited customs, historical continuity, established ways of doing things | More novel | More traditional |
| | `Self-Expression` | Individuality, originality, creativity, acting in one's own way | More prescribed | More self-expressive |
| | `Charisma` | Exceptional personalities, distinctive personal authority, extraordinary qualities | More routine | More charismatic |
| | `Egalitarian` | Equality, reciprocal respect, universal treatment of persons | Less egalitarian | More egalitarian |
| | `Utilitarian` | Practical usefulness, efficiency, productivity, achievement of concrete ends | Less utilitarian | More utilitarian |

A real ZCTA record, abbreviated:

| geo_id | year | Charisma | Glamour | Neighborliness | … | n_venues | n_categories |
|---|---|---:|---:|---:|---|---:|---:|
| 28722 | 2016 | 3.08 | 2.91 | 3.07 | … | 73 | 146 |

Longer definitions are in [`docs/CODEBOOK.md`](docs/CODEBOOK.md) and provenance notes in [`data/README.md`](data/README.md).

## Quickstart

```python
import pandas as pd

df = pd.read_parquet("data/processed/toy/urban_scenes_zcta.parquet")  # toy file: output is synthetic; to use the released data instead, download the Parquet file from Zenodo
print(df.head(3).iloc[:, [0, 1, 2, 3, 10, 17, 18]])                     # a few columns of the first rows

df = df[(df.year == 2021) & (df.n_venues >= 50)]
print(df.nlargest(5, "Neighborliness")[["geo_id", "Neighborliness", "n_venues"]])
```

Output (synthetic toy data, so the values are illustrative only):

```text
  geo_id  year  Charisma  Corporateness  Neighborliness  n_venues  n_categories
0  45202  2015      3.21           2.77            2.86        81            15
1  85001  2019      3.17           2.82            3.05       258            15
2  60601  2019      3.14           2.81            3.00       270            15

   geo_id  Neighborliness  n_venues
8   77002            3.08       148
5   10001            3.07       146
33  85001            3.02       104
21  45202            2.85       137
25  90012            2.84       123
```

**Filter on `n_venues`.** A score is an average over the venues of an area, so one with *only a few venues can be swung by a single venue*. The median ZCTA-year rests on **26 venues**, and the `>= 50` filter above keeps about **40%** of ZCTA-years. The release sets *no cutoff*; **report the one you use**.

## Method

![Pipeline from Google Places venues to yearly area aggregates](docs/img/data_release_diagram.png)

*The full pipeline, from Google Places venues to yearly area aggregates.*

**Where the scores come from.** The scores come from *earlier Scenes work*, which coded venue categories **by hand** (with training materials, a coding handbook and repeated independent coding) and carried those codes to **Yelp's categories**. Google Places uses different category names, so the Yelp scores are *carried over by meaning*, following Gubert et al. (2025, *J. Internet Serv. Appl.*).

![Cross-platform semantic mapping of Yelp and Google Places categories](docs/img/mapping_process_embeddings.png)

*The category mapping (steps 1–3 below). Yelp categories become hierarchical sentences and Google Places categories become venue sentences; both are embedded (384 numbers each) and each venue category takes the scores of its **most similar** Yelp category. Vector source: [`docs/img/mapping_process_embeddings.pdf`](docs/img/mapping_process_embeddings.pdf).*

1. **Clean.** Remove generic Google Places labels such as `point_of_interest`.
2. **Match by meaning.** Match each Google Places category to the *most similar* Yelp category.
   - *Yelp side:* each Yelp category is described by a short sentence that joins its levels in the Yelp hierarchy (for example "Active Life" and "Amusement Parks"). All **1,543** Yelp leaf categories are candidates for matching; **1,276** of them are the closest match of at least one of the 4,569 Google Places categories.
   - *Embedding:* a language model (**Sentence-BERT, `all-MiniLM-L6-v2`**) turns each description into a list of 384 numbers, so that phrases with similar meanings get similar lists.
   - *Matching:* each Google category takes the **15 scores** of the Yelp category whose list is closest (*cosine similarity*).
3. **Venue profile.** Average the 15 scores of *all of a venue's categories* into one profile for the venue.
4. **Activity.** Mark a venue **active from the year of its first review to the year of its last review**, inclusive. Review dates are the only evidence of when a venue operated, so this is an *estimate* of opening and closing.
5. **Aggregate.** Average the profiles of the active venues in each area and year, giving *every venue the same weight*.

## Validation

The manuscript describes the main technical validation analyses. Additional results, figures and numerical summaries are available in the `results/` directory; the code is in `src/`.

- **Coverage.** *Venue counts track population closely* for ZIP code areas (Spearman **0.92**) and counties (**0.96**), but only *weakly for census tracts* (**0.26**; computed in `notebooks/01_geographic_coverage.ipynb` with ACS population), which vary widely in land area and land use.
- **Stability over time.** Change is the *Euclidean distance* between an area's 15 scores in consecutive years. For ZIP code areas with at least 50 venues the **median year-to-year change is 0.05**, against a **median difference of 0.27** between two such areas (in 2019) (`results/files/15_readme_statistics_real.csv`). Areas with fewer than about ten venues change much more, and part of all change reflects how venues are dated (see Limitations).

![Year-to-year change in scene scores](docs/img/03_mean_scene_change_h3_r6_real.png)

*Temporal stability. (a) Mean Euclidean distance between consecutive yearly scene vectors per H3 resolution-6 cell. (b) Active venues per state, 2015–2021. (c) Change against venues per cell: cells with few venues change most.*

- **Spatial resolution.** *Finer H3 cells can differ from their parent cell* even when the parent has many venues, so coarser units can hide local variation. **Check key findings at more than one resolution.**
- **Choice of embedding model.** We re-ran step 2 with **five other embedding models**.
  - *Venue-category assignments:* **71–81%** keep their original Scenes vector when categories are weighted by the number of venues carrying them (59–74% when each category counts once).
  - *Areas:* for ZIP code areas with at least 50 venues (reference year 2019, [`results/files/15_readme_statistics_real.csv`](results/files/15_readme_statistics_real.csv)), scores move by a **median of 0.08–0.11** (distance over the 15 dimensions), about *a third of the median difference between two such areas*. The pattern of what makes each area distinctive stays similar (median correlation **0.85–0.91**). *Areas with few venues move much more.*
  - *Where it comes from:* the change is spread over many categories; the 50 whose reassignment matters most (venues times distance) account for about *half* of it. Some frequent categories are matched differently by different models; for example, the released mapping gives "Coffee shop" the scores of Yelp's "Beverage Store", while four of the five alternatives choose "Coffeeshops".
  - *Reading it:* these comparisons show **how far the models disagree, not which is right**. See notebooks `05`, `06_spatial_model_sensitivity` and `07`.

## Limitations

- **Coverage.** *Google Places covers some regions and venue types better than others.* Informal and private activity is under-represented, and venues that closed before the data were collected are missing.
- **Dating.** *First and last review years only approximate when a venue opened and closed.* A change from one year to the next can therefore reflect a change in reviewing, or in which venues were observed, and not an opening or closing. **2021 covers about nine months** (January to September).
- **Mapping errors.** Category scores come from *matching names by meaning*, so some categories are matched wrongly. **No human rating of the matches has been completed yet.**
- **Multi-category venues.** Venue scores are the *plain mean* of the scores of a venue's categories. They differ from the venue scores in the source file used in earlier work for venues with several categories (per-dimension correlation 0.78–0.93 over all venues and 0.63–0.84 among multi-category venues; single-category venues agree to r ≥ 0.998), because the rule behind the earlier scores could not be reproduced (`results/files/04b_*`).
- **Spatial units.** *ZCTAs, tracts and H3 cells are not natural neighborhoods.*
- **Interpretation.** The scores describe the **venues of an area, not its residents**. The data support *description, comparison and association*, **not causal claims**.

## Citation

```bibtex
@unpublished{santos2026scenes,
  title  = {Spatiotemporal cultural scene indicators for the United States from Google Places data},
  author = {Santos, Gustavo H. and Silver, Daniel and Clark, Terry N. and Silva, Thiago H.},
  year   = {2026},
  note   = {Manuscript in preparation}
}
```

The category mapping follows:

```bibtex
@article{gubert2025jisa,
  title   = {Urban Cultural Signature with Web Data: A Case Study with Google Places Venues},
  author  = {Gubert, Fernanda R. and Santos, Gustavo H. and Delgado, Myriam and Silver, Daniel and Silva, Thiago H.},
  journal = {Journal of Internet Services and Applications},
  volume  = {16},
  number  = {1},
  pages   = {388--406},
  year    = {2025},
  doi     = {10.5753/jisa.2025.5155}
}
```

An earlier use of the same venue data is Gubert et al., "Culture Fingerprint: Identification of Culturally Similar Urban Areas Using Google Places Data", ASONAM 2024 (LNCS 15212, doi:10.1007/978-3-031-78538-2_25).

Cite the dataset record and its exact version (currently 1.0.0):

```bibtex
@dataset{santos2026scenes_data,
  title     = {U.S. Cultural Scenes dataset},
  author    = {Santos, Gustavo H. and Silver, Daniel and Clark, Terry N. and Silva, Thiago H.},
  year      = {2026},
  version   = {1.0.0},
  publisher = {Zenodo},
  doi       = {10.5281/zenodo.23645534}
}
```

## Reproduce

```bash
conda env create -f environment.yml && conda activate cultural-scenes-atlas   # or: pip install -r requirements-lock.txt for the exact versions used (Python 3.11); steps 11-14 also need `requirements-embeddings.txt`
./src/run_toy.sh
```

This runs steps 00-10 and 15 on the synthetic toy source (steps 11-14, the embedding-model comparison, need the Yelp category table and a GPU; see `src/README.md`). The first run needs internet access to install the DuckDB `h3` extension. Steps, real-source setup and environment notes are in [`src/README.md`](src/README.md).

## Repository layout

```text
├── src/          processing pipeline
├── data/         provenance notes, toy data, data license
├── docs/         codebook, figures
├── results/      validation summaries and figures
├── notebooks/    exploratory analysis
└── website/      interactive atlas (published with GitHub Pages)
```

## License

Code: MIT ([`LICENSE`](LICENSE)). Released datasets: CC BY 4.0 ([`data/LICENSE`](data/LICENSE)). Source-level Google Places records and review text are not redistributed.

**Terms of the source data.** The Google Local Reviews (2021) dataset states no licence or terms of use on its page, only a request to cite two papers (see Acknowledgements). We release only aggregates (area-level scores, venue and category counts, and a category-to-score table), with no venue records, coordinates, review text or user identifiers. Users are responsible for complying with Google's terms for the underlying content.

## Acknowledgements

Venue data come from Google Places, as released in the Google Local Reviews (2021) dataset of the UCSD McAuley Lab. Category scores build on the Scenes coding of Silver & Clark (2016).

The Google Local Reviews (2021) dataset (<https://mcauleylab.ucsd.edu/public_datasets/gdrive/googlelocal/>) asks users to cite: Li, J., Shang, J. & McAuley, J. (2022), "UCTopic: Unsupervised Contrastive Learning for Phrase Representations and Topic Mining", ACL 2022; and Yan, A., He, Z., Li, J., Zhang, T. & McAuley, J. (2023), "Personalized Showcases: Generating Multi-Modal Explanations for Recommendations", SIGIR 2023. The page states no licence or terms of use (see Licence).

This study was supported by the Conselho Nacional de Desenvolvimento Científico e Tecnológico (CNPq; processes 314603/2023-9, 441444/2023-7 and 444724/2024-9). This research is also part of INCT TILD-IAR, funded by CNPq (process 408490/2024-1).

## AI assistance

Much of the code, the interactive atlas and its artwork in this repository were produced with AI tools, under the authors' direction: Codex (including its image generation) and Claude.

**Inputs.** The tools were given the Scenes Theory material: the 15 dimensions and their definitions, the three families (Theatricality, Authenticity, Legitimacy), the *Scenescapes* book (Silver & Clark, 2016) and related papers, and a description of the pipeline (Yelp categories, Google Places categories, venues, ZIP areas).

**Procedure.** The work was iterative and human-directed. The authors described each component; the tools generated candidates; the authors reviewed them, selected what to keep and requested changes, over many rounds.

**What was produced.**
- *Codex:* parts of the pipeline and analysis code, the atlas in `website/`, and, with its image generation, the engraved artwork on the About page (hero, family, card, pipeline, postmark and ornament images in `website/public/art/`).
- *Claude:* the embedding-model sensitivity analyses (steps 11–14; notebooks `05`, `06_spatial_model_sensitivity` and `07`) and their figures, and checks of reported numbers against the results files. It also rewrote this README, using as its basis the authors' manuscript draft (the dimension descriptions, the data and method descriptions and the usage notes).

**Verification.** The authors reviewed the outputs. The analyses were checked against the released data: the re-run of the original model reproduces at least 99.9% of the released category mapping (all of it, in the run reported) and the released area tables, and the scripts stop otherwise. The authors take responsibility for the code, data and text.

## Contact

Open a GitHub issue for problems with the data or documentation. Research questions: gustavohenriquesantos@alunos.utfpr.edu.br
