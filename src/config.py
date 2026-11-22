"""Central path configuration for the U.S. Cultural Scenes dataset pipeline.

Every pipeline script is run with ``--source {toy,real}``. Toy paths point at
the small, synthetic, no-Google-content sample committed in this repo
(``data/raw/toy/``); real paths point at the external, un-redistributed
source datasets that live in sibling repositories on this machine. The same
code runs against either source — only the paths differ.
"""

from __future__ import annotations

import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent

# --- Toy (committed, synthetic, no Google content) -------------------------
TOY_RAW_DIR = REPO_ROOT / "data" / "raw" / "toy"
TOY_POIS_PARQUET = TOY_RAW_DIR / "pois.parquet"
TOY_REVIEWS_DUCKDB = TOY_RAW_DIR / "reviews.duckdb"
TOY_MAPPING_CSV = TOY_RAW_DIR / "category_scene_mapping.csv"

# --- Real external sources (not copied into this repo; too large / --------
# --- not ours to redistribute in raw form) ----------------------------------
# Override any of these with environment variables; the sibling-directory
# layout below is only a fallback for the original development machine.
EXTERNAL_ROOT = REPO_ROOT.parent
ENV_POIS = "CULTURAL_SCENES_POIS"
ENV_REVIEWS = "CULTURAL_SCENES_REVIEWS"
ENV_MAPPING = "CULTURAL_SCENES_MAPPING"
REAL_POIS_PARQUET = Path(
    os.environ.get(ENV_POIS, EXTERNAL_ROOT / "gplaces" / "data" / "gplaces_pois.parquet")
)
REAL_REVIEWS_DUCKDB = Path(
    os.environ.get(
        ENV_REVIEWS, EXTERNAL_ROOT / "gplaces" / "data" / "review_gplaces.duckdb"
    )
)
REAL_MAPPING_CSV = Path(
    os.environ.get(
        ENV_MAPPING,
        EXTERNAL_ROOT
        / "scenes_google_and_more"
        / "amenities_category_and_scenes_dimensions"
        / "google_places_categories_scenes_dimensions.csv",
    )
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
        missing = [
            f"{var} (looked for {path})"
            for var, path in (
                (ENV_POIS, REAL_POIS_PARQUET),
                (ENV_REVIEWS, REAL_REVIEWS_DUCKDB),
                (ENV_MAPPING, REAL_MAPPING_CSV),
            )
            if not path.exists()
        ]
        if missing:
            raise FileNotFoundError(
                "Real-source input(s) not found; set the environment "
                "variable(s): " + "; ".join(missing)
            )
        return {
            "pois": REAL_POIS_PARQUET,
            "reviews": REAL_REVIEWS_DUCKDB,
            "mapping": REAL_MAPPING_CSV,
            "processed_dir": REAL_PROCESSED_DIR,
        }
    raise ValueError(f"Unknown source {source!r}; expected 'toy' or 'real'")


# --- Cross-model comparison of the Yelp -> Google mapping (steps 11-12) ------
# The Yelp side (leaf categories, hierarchical matching phrases, and their
# scene scores) is not produced in this repo; see data/external/yelp/README.md.
ENV_YELP = "CULTURAL_SCENES_YELP"
TOY_YELP_CSV = TOY_RAW_DIR / "yelp_categories_scenes.csv"
REAL_YELP_CSV = Path(
    os.environ.get(
        ENV_YELP, REPO_ROOT / "data" / "external" / "yelp" / "yelp_categories_scenes.csv"
    )
)

# GPU for step 11. By default the visible GPUs are left as they are (torch uses the first one, or the CPU).
# Set CULTURAL_SCENES_CUDA_DEVICE to a GPU index or UUID to restrict step 11 to one device, or to an
# empty value to force the CPU. The released comparison used an RTX A6000.
ENV_CUDA_DEVICE = "CULTURAL_SCENES_CUDA_DEVICE"
CUDA_DEVICE = os.environ.get(ENV_CUDA_DEVICE)  # None: do not restrict

# Embedding models compared for the Yelp -> Google hop. The first entry is the
# baseline that produced the released mapping table. `prefix` is prepended to
# every text (for models that require an instruction prefix). Resolved HF revisions are recorded in
# results/files/11_models_<source>.json.
BASELINE_MODEL = "all-MiniLM-L6-v2"
MAPPING_MODELS = [
    {"name": "all-MiniLM-L6-v2", "hf_id": "sentence-transformers/all-MiniLM-L6-v2", "prefix": ""},
    {"name": "all-MiniLM-L12-v2", "hf_id": "sentence-transformers/all-MiniLM-L12-v2", "prefix": ""},
    {"name": "all-mpnet-base-v2", "hf_id": "sentence-transformers/all-mpnet-base-v2", "prefix": ""},
    {
        "name": "paraphrase-multilingual-MiniLM-L12-v2",
        "hf_id": "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2",
        "prefix": "",
    },
    {"name": "bge-base-en-v1.5", "hf_id": "BAAI/bge-base-en-v1.5", "prefix": ""},
    {"name": "gte-base", "hf_id": "thenlper/gte-base", "prefix": ""},
]


def get_yelp_path(source: str) -> Path:
    """Path of the Yelp categories + scene scores CSV for a source."""
    if source == "toy":
        return TOY_YELP_CSV
    if source == "real":
        if not REAL_YELP_CSV.exists():
            raise FileNotFoundError(
                f"Yelp categories file not found; set {ENV_YELP} "
                f"(looked for {REAL_YELP_CSV}); see data/external/yelp/README.md"
            )
        return REAL_YELP_CSV
    raise ValueError(f"Unknown source {source!r}; expected 'toy' or 'real'")
