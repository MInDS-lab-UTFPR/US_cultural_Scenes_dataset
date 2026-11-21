#!/usr/bin/env bash
# Run the full pipeline on the synthetic toy source.
set -euo pipefail
cd "$(dirname "$0")"
python 00_generate_toy_sample.py
for s in 01_prepare_geographies 02_clean_categories 03_map_scenes 04_compute_venue_scenes \
         05_aggregate_h3 06_aggregate_zcta 07_aggregate_tract 08_validate_mapping \
         09_validate_spatial_stability 10_validate_temporal_stability 15_readme_statistics; do
  python "$s.py" --source toy
done
