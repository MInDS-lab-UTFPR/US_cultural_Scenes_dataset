"""Redo the Yelp -> Google Places hop of the semantic mapping with several
sentence-embedding models.

In the released mapping, every Google category is embedded (all-MiniLM-L6-v2)
and assigned the 15-d scene vector of the most cosine-similar Yelp leaf
category, where each Yelp leaf is represented by its hierarchical phrase
(e.g. "Italian Restaurants Abruzzese"). Every released Google vector equals some Yelp
leaf vector, so the hop is a pure nearest-neighbour assignment. Here the
embedding model is swapped (config.MAPPING_MODELS) and everything else is kept
fixed: same Yelp leaves, same Yelp scene vectors, same Google category list.

Requires the embedding packages (torch, sentence-transformers; see requirements-embeddings.txt) and
runs on a single GPU (config.CUDA_DEVICE).

Input:  <mapping> (csv; supplies the Google category list), Yelp categories csv
Output: <processed_dir>/11_mapping_<model>.parquet
            (category, yelp_leaf, top1_sim, margin, top5_leaves, 15 scene cols);
            top5_leaves lists the five most similar Yelp leaves, best first
        results/files/11_models_<source>.json (model revisions, versions)
"""

from __future__ import annotations

import json
import os
from pathlib import Path

from config import (
    CUDA_DEVICE,
    FILES_DIR,
    MAPPING_MODELS,
    SCENE_COLUMNS,
    get_paths,
)

# Restrict visible GPUs before torch is imported (only when a device is configured).
if CUDA_DEVICE is not None:
    os.environ["CUDA_VISIBLE_DEVICES"] = CUDA_DEVICE

import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

from mapping_robustness import alt_mapping_path, load_mapping_table, load_yelp  # noqa: E402
from utils import ensure_dir, source_arg_parser  # noqa: E402

TOP_K = 5  # number of best-matching Yelp leaves saved per Google category


def resolved_revision(hf_id: str) -> str | None:
    """Commit hash of the locally cached snapshot of a model."""
    try:
        from huggingface_hub import snapshot_download

        return Path(snapshot_download(hf_id, local_files_only=True)).name
    except Exception:
        return None


def assign(sims: np.ndarray, k: int = TOP_K) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Indices of the k most similar Yelp leaves (best first), the top-1
    similarity, and its margin over the runner-up."""
    k = min(k, sims.shape[1])
    idx = np.argpartition(-sims, k - 1, axis=1)[:, :k]
    s = np.take_along_axis(sims, idx, axis=1)
    order = np.argsort(-s, axis=1, kind="stable")
    idx = np.take_along_axis(idx, order, axis=1)
    s = np.take_along_axis(s, order, axis=1)
    return idx, s[:, 0], s[:, 0] - s[:, 1]


def main() -> None:
    args = source_arg_parser(__doc__).parse_args()
    import sentence_transformers
    import torch
    from sentence_transformers import SentenceTransformer

    paths = get_paths(args.source)
    out_dir = ensure_dir(paths["processed_dir"])
    ensure_dir(FILES_DIR)

    google = load_mapping_table(paths["mapping"])
    yelp = load_yelp(args.source)
    categories = google["category"].astype(str).tolist()
    yelp_scores = yelp[SCENE_COLUMNS].to_numpy()
    device = "cuda" if torch.cuda.is_available() else "cpu"
    device_name = torch.cuda.get_device_name(0) if device == "cuda" else "cpu"
    print(f"[{args.source}] {len(categories):,} Google categories x {len(yelp):,} Yelp leaves; device: {device_name}")

    model_records = []
    for spec in MAPPING_MODELS:
        model = SentenceTransformer(spec["hf_id"], device=device)
        prefix = spec["prefix"]
        enc = dict(batch_size=256, normalize_embeddings=True, convert_to_numpy=True)
        g_emb = model.encode([prefix + c for c in categories], **enc)
        y_emb = model.encode([prefix + p for p in yelp["matching_phrase"]], **enc)
        sims = g_emb @ y_emb.T
        top_k, top_sim, margin = assign(sims)
        top = top_k[:, 0]
        leaves = yelp["yelp_leaf"].to_numpy()

        out = pd.DataFrame({
            "category": categories,
            "yelp_leaf": leaves[top],
            "top1_sim": top_sim,
            "margin": margin,
            "top5_leaves": list(leaves[top_k]),
        })
        out[SCENE_COLUMNS] = yelp_scores[top]
        out.to_parquet(alt_mapping_path(out_dir, spec["name"]), index=False)
        model_records.append({**spec, "revision": resolved_revision(spec["hf_id"]),
                              "embedding_dim": int(g_emb.shape[1])})
        print(f"  {spec['name']}: mean top-1 sim {top_sim.mean():.3f}, mean margin {margin.mean():.3f}")
        del model
        torch.cuda.empty_cache()

    meta = {
        "source": args.source,
        "device": device_name,
        "cuda_visible_devices": CUDA_DEVICE if CUDA_DEVICE is not None else os.environ.get("CUDA_VISIBLE_DEVICES"),
        "torch": torch.__version__,
        "sentence_transformers": sentence_transformers.__version__,
        "n_google_categories": len(categories),
        "n_yelp_leaves": len(yelp),
        "models": model_records,
    }
    meta_path = FILES_DIR / f"11_models_{args.source}.json"
    meta_path.write_text(json.dumps(meta, indent=2))
    print(f"Wrote {meta_path}")


if __name__ == "__main__":
    main()
