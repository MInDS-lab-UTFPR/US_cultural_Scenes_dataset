"""Do the embedding models retrieve the same five Yelp categories for a Google
category?

For every Google category, each model (step 11) ranks all Yelp leaf categories by
similarity to it. This step compares the five best-ranked Yelp leaves across
models, per Google category, with:
  - overlap@5: how many of the five leaves two models share, divided by 5
    (1 = same five, 0 = none in common; order is ignored);
  - identical top five: the two sets are the same;
  - at least one shared leaf in the top five;
  - same top-1 leaf (the leaf that determines the released Scenes vector);
  - top-1 in the other's top five: the share of cases where one model's best match
    is among the other's five best (averaged over both directions), which shows
    whether disagreement on the top-1 leaf is a near-miss or a different match.
Everything is weighted by the number of venues carrying each category. Each model
is compared with the baseline (all-MiniLM-L6-v2, the released table) and with
every other model.

Input:  <processed_dir>/11_mapping_<model>.parquet (top5_leaves),
        <processed_dir>/02_poi_categories_long.parquet, <mapping> (csv)
Output: results/files/13_top5_matches_<source>.csv
        results/files/13_top5_examples_<source>.csv (the most frequent categories)
"""

from __future__ import annotations

import itertools

import numpy as np
import pandas as pd

from config import BASELINE_MODEL, FILES_DIR, get_paths
from mapping_robustness import alt_mapping_path, load_mapping_table, model_names
from utils import ensure_dir, get_connection, source_arg_parser

N_EXAMPLES = 15


def compare(top_a: np.ndarray, top_b: np.ndarray, weights: np.ndarray) -> dict:
    """Agreement of two (n_categories, 5) arrays of Yelp leaf ids, best first."""
    keep = weights > 0
    a, b, w = top_a[keep], top_b[keep], weights[keep]
    shared = (a[:, :, None] == b[:, None, :]).sum(axis=(1, 2))  # leaves are unique within a row
    k = a.shape[1]
    a1_in_b = (a[:, :1] == b).any(axis=1).astype(float)  # float: bool + bool would be a logical OR
    b1_in_a = (b[:, :1] == a).any(axis=1).astype(float)
    return {
        "n_categories": int(keep.sum()),
        "overlap_at_5_venue_weighted": float(np.average(shared / k, weights=w)),
        "identical_top5_venue_weighted": float(np.average(shared == k, weights=w)),
        "at_least_one_shared_venue_weighted": float(np.average(shared >= 1, weights=w)),
        "same_top1_venue_weighted": float(np.average(a[:, 0] == b[:, 0], weights=w)),
        "top1_in_other_top5_venue_weighted": float(np.average((a1_in_b + b1_in_a) / 2, weights=w)),
    }


def main() -> None:
    args = source_arg_parser(__doc__).parse_args()
    paths = get_paths(args.source)
    proc = paths["processed_dir"]
    ensure_dir(FILES_DIR)

    categories = load_mapping_table(paths["mapping"])["category"].astype(str)
    counts = get_connection().execute(f"""
        SELECT category, COUNT(DISTINCT gmap_id) AS n_venues
        FROM read_parquet('{proc / "02_poi_categories_long.parquet"}') GROUP BY category
    """).df().set_index("category")["n_venues"]
    weights = counts.reindex(categories).fillna(0).to_numpy(float)

    tops, ids = {}, {}
    for name in model_names():
        m = pd.read_parquet(alt_mapping_path(proc, name)).set_index("category").loc[categories]
        tops[name] = np.stack(m["top5_leaves"].to_numpy())
        for leaf in np.unique(tops[name]):
            ids.setdefault(leaf, len(ids))
    coded = {name: np.vectorize(ids.__getitem__)(t) for name, t in tops.items()}

    rows = []
    for name in model_names()[1:]:
        rows.append({"pair_type": "vs_baseline", "model_a": BASELINE_MODEL, "model_b": name,
                     **compare(coded[BASELINE_MODEL], coded[name], weights)})
    for a, b in itertools.combinations(model_names()[1:], 2):
        rows.append({"pair_type": "model_model", "model_a": a, "model_b": b,
                     **compare(coded[a], coded[b], weights)})
    out = pd.DataFrame(rows)
    out.to_csv(FILES_DIR / f"13_top5_matches_{args.source}.csv", index=False)

    # Most frequent categories, with every model's five best Yelp leaves.
    frequent = categories.to_numpy()[np.argsort(-weights, kind="stable")[:N_EXAMPLES]]
    position = {c: i for i, c in enumerate(categories)}
    examples = [{"category": c, "n_venues": int(weights[position[c]]), "model": name,
                 "top5_yelp_leaves": " | ".join(tops[name][position[c]])}
                for c in frequent for name in model_names()]
    pd.DataFrame(examples).to_csv(FILES_DIR / f"13_top5_examples_{args.source}.csv", index=False)

    show = ["model_b", "overlap_at_5_venue_weighted", "identical_top5_venue_weighted",
            "at_least_one_shared_venue_weighted", "same_top1_venue_weighted", "top1_in_other_top5_venue_weighted"]
    with pd.option_context("display.width", 220, "display.max_columns", 20, "display.float_format", "{:.2f}".format):
        print(out[out.pair_type == "vs_baseline"][show].to_string(index=False))
        mm = out[out.pair_type == "model_model"]
        print("between alternative models (min-max): overlap@5 "
              f"{mm.overlap_at_5_venue_weighted.min():.2f}-{mm.overlap_at_5_venue_weighted.max():.2f}, identical "
              f"{mm.identical_top5_venue_weighted.min():.2f}-{mm.identical_top5_venue_weighted.max():.2f}, same top-1 "
              f"{mm.same_top1_venue_weighted.min():.2f}-{mm.same_top1_venue_weighted.max():.2f}")


if __name__ == "__main__":
    main()
