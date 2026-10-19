"""Shared helpers for the cross-model analysis of the Yelp -> Google mapping
(steps 11-12)."""

from __future__ import annotations

import re
from pathlib import Path

import pandas as pd

from config import BASELINE_MODEL, MAPPING_MODELS, SCENE_COLUMNS, get_yelp_path


def model_slug(name: str) -> str:
    """Filesystem-safe model name."""
    return re.sub(r"[^A-Za-z0-9.]+", "-", name).strip("-")


def alt_mapping_path(processed_dir: Path, model_name: str) -> Path:
    return processed_dir / f"11_mapping_{model_slug(model_name)}.parquet"


def model_names() -> list[str]:
    names = [m["name"] for m in MAPPING_MODELS]
    if names[0] != BASELINE_MODEL:
        raise ValueError("The first entry of MAPPING_MODELS must be the baseline model")
    return names


def load_yelp(source: str) -> pd.DataFrame:
    """Yelp leaves with matching phrase and 15 scene scores."""
    df = pd.read_csv(get_yelp_path(source))
    missing = [c for c in ["yelp_leaf", "matching_phrase", *SCENE_COLUMNS] if c not in df.columns]
    if missing:
        raise ValueError(f"Yelp file is missing columns: {missing}")
    if not df["yelp_leaf"].is_unique:
        raise ValueError("Yelp leaf categories must be unique")
    return df


def load_mapping_table(path: Path) -> pd.DataFrame:
    """Google category -> 15 scene scores table (released mapping)."""
    df = pd.read_csv(path)
    return df[["category", *SCENE_COLUMNS]]
