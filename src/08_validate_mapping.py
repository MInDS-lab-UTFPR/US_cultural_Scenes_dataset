"""Prepare a stratified random sample of category-to-scene mappings for
human-coder review (Technical Validation 5.1: correct / plausible /
incorrect ratings and inter-coder agreement).

Categories are stratified by observed frequency (rare / medium / common,
by tercile of venue count) so the sample isn't dominated by a handful of
ubiquitous categories (e.g. "Restaurant"). For each sampled category we
report its top-3 highest-scoring scene dimensions, to give a human coder
something concrete to judge plausibility against.

This script produces the *sample and scoring template*; the actual
correct/plausible/incorrect ratings and agreement statistics are a human
task to be completed afterward and are not fabricated here.

Input:  <processed_dir>/02_poi_categories_long.parquet, <mapping> (csv)
Output: results/files/08_mapping_validation_sample_<source>.csv
        (columns: category, n_venues, frequency_stratum, top_dimensions,
         rating [blank], notes [blank])
"""

from __future__ import annotations

import pandas as pd

from config import FILES_DIR, SCENE_COLUMNS, get_paths
from utils import ensure_dir, get_connection, scene_columns_sql, source_arg_parser

N_PER_STRATUM = 30


def main() -> None:
    args = source_arg_parser(__doc__).parse_args()
    paths = get_paths(args.source)
    out_dir = paths["processed_dir"]
    in_path = out_dir / "02_poi_categories_long.parquet"
    ensure_dir(FILES_DIR)
    sample_path = FILES_DIR / f"08_mapping_validation_sample_{args.source}.csv"

    con = get_connection()

    con.execute(f"""
        CREATE TABLE category_freq AS
        SELECT category, COUNT(*) AS n_venues
        FROM read_parquet('{in_path}')
        GROUP BY category
    """)
    con.execute("""
        CREATE TABLE category_freq_strata AS
        SELECT *, NTILE(3) OVER (ORDER BY n_venues) AS tercile
        FROM category_freq
    """)

    scene_cols = scene_columns_sql("m.")
    con.execute(f"""
        CREATE TABLE mapping_with_top_dims AS
        SELECT f.category, f.n_venues, f.tercile, {scene_cols}
        FROM category_freq_strata f
        JOIN read_csv_auto('{paths["mapping"]}') m ON f.category = m.category
    """)

    df = con.execute("SELECT * FROM mapping_with_top_dims").df()

    def top_dims(row) -> str:
        scores = row[SCENE_COLUMNS].astype(float)
        top3 = scores.sort_values(ascending=False).head(3)
        return "; ".join(f"{dim} ({score:.2f})" for dim, score in top3.items())

    df["top_dimensions"] = df.apply(top_dims, axis=1)
    df["frequency_stratum"] = df["tercile"].map({1: "rare", 2: "medium", 3: "common"})

    sample_frames = []
    for stratum, group in df.groupby("frequency_stratum"):
        n = min(N_PER_STRATUM, len(group))
        sample_frames.append(group.sample(n=n, random_state=20260824))
    sample = pd.concat(sample_frames, ignore_index=True)

    out_cols = ["category", "n_venues", "frequency_stratum", "top_dimensions"]
    sample = sample[out_cols].copy()
    sample["rating"] = ""  # to be filled in by human coders: correct / plausible / incorrect
    sample["notes"] = ""
    sample = sample.sort_values(["frequency_stratum", "category"])
    sample.to_csv(sample_path, index=False)

    print(f"[{args.source}] {len(df):,} categories with mapping + frequency data")
    print(f"  Stratified sample: {len(sample):,} categories "
          f"({sample['frequency_stratum'].value_counts().to_dict()}) -> {sample_path}")
    print("  Ratings/agreement pending human coding (see 08_mapping_validation_sample_*.csv).")


if __name__ == "__main__":
    main()
