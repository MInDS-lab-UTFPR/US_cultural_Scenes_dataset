"""Central path configuration for the Cultural Scenes Atlas pipeline.

Every pipeline script is run with ``--source {toy,real}``. Toy paths point at
the small, synthetic, no-Google-content sample committed in this repo
(``data/raw/toy/``); real paths point at the external, un-redistributed
source datasets that live in sibling repositories on this machine. The same
code runs against either source — only the paths differ.
"""

from __future__ import annotations

from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent

# --- Toy (committed, synthetic, no Google content) -------------------------
TOY_RAW_DIR = REPO_ROOT / "data" / "raw" / "toy"
TOY_POIS_PARQUET = TOY_RAW_DIR / "pois.parquet"
TOY_REVIEWS_DUCKDB = TOY_RAW_DIR / "reviews.duckdb"
TOY_MAPPING_CSV = TOY_RAW_DIR / "category_scene_mapping.csv"

# --- Real external sources (not copied into this repo; too large / --------
# --- not ours to redistribute in raw form) ----------------------------------
EXTERNAL_ROOT = REPO_ROOT.parent
REAL_POIS_PARQUET = EXTERNAL_ROOT / "gplaces" / "data" / "gplaces_pois.parquet"
REAL_REVIEWS_DUCKDB = EXTERNAL_ROOT / "gplaces" / "data" / "review_gplaces.duckdb"
REAL_MAPPING_CSV = (
    EXTERNAL_ROOT
    / "scenes_google_and_more"
    / "amenities_category_and_scenes_dimensions"
    / "google_places_categories_scenes_dimensions.csv"
)

# --- Processed outputs -------------------------------------------------------
PROCESSED_DIR = REPO_ROOT / "data" / "processed"
TOY_PROCESSED_DIR = PROCESSED_DIR / "toy"
REAL_PROCESSED_DIR = PROCESSED_DIR / "real"

RESULTS_DIR = REPO_ROOT / "results"
FIGURES_DIR = RESULTS_DIR / "figures"
FILES_DIR = RESULTS_DIR / "files"

# The 15 Scenes Theory dimensions, in the same column order used by the
# source parquet (alphabetical). "Self-Expression" contains a hyphen and
# must be quoted in SQL.
SCENE_COLUMNS = [
    "Charisma",
    "Corporateness",
    "Egalitarian",
    "Ethnicity",
    "Exhibitionism",
    "Formality",
    "Glamour",
    "Locality",
    "Neighborliness",
    "Rationality",
    "Self-Expression",
    "State",
    "Tradition",
    "Transgression",
    "Utilitarian",
]

# Generic Google Places tags that carry no scene/category information.
GENERIC_CATEGORY_TAGS = {"point_of_interest", "establishment"}

# Years covered by the nationwide review corpus.
YEAR_RANGE = list(range(2015, 2022))

H3_RESOLUTIONS = [6, 7, 8]
_FINEST_H3_RESOLUTION = max(H3_RESOLUTIONS)


def get_paths(source: str) -> dict[str, Path]:
    """Return the {pois, reviews, mapping, processed_dir} paths for a source."""
    if source == "toy":
        return {
            "pois": TOY_POIS_PARQUET,
            "reviews": TOY_REVIEWS_DUCKDB,
            "mapping": TOY_MAPPING_CSV,
            "processed_dir": TOY_PROCESSED_DIR,
        }
    if source == "real":
        return {
            "pois": REAL_POIS_PARQUET,
            "reviews": REAL_REVIEWS_DUCKDB,
            "mapping": REAL_MAPPING_CSV,
            "processed_dir": REAL_PROCESSED_DIR,
        }
    raise ValueError(f"Unknown source {source!r}; expected 'toy' or 'real'")
