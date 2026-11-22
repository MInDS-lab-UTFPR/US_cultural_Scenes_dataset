# Yelp category side of the Yelp -> Google semantic mapping

`yelp_categories_scenes.csv` (1,543 Yelp leaf categories) is used by
`src/11_build_alt_mappings.py` to redo the Yelp -> Google hop with different
embedding models. Columns: `yelp_leaf`, `matching_phrase` (hierarchical Yelp
phrase embedded for matching), and the 15 scene scores of that Yelp leaf.

Provenance (github.com/diegookawa/google_places_enricher_2.0 @ ed86def454acaef1ef1a21958b6a49be70814bc4):
- scene scores:     `notebooks/data/finalMatchYelp.csv`
- matching phrases: `google_places_enricher_2_0/static/data/input/yelp_phrases.csv`

The code that prepares the other real inputs of the pipeline (`gplaces_pois.parquet`, `review_gplaces.duckdb`) from the UCSD Google Local Reviews files is in the same repository (github.com/diegookawa/google_places_enricher_2.0). This table is not redistributed with the dataset; obtain it from that repository.

The CSV is not tracked by git (`data/external/` is ignored). Override the location with
the `CULTURAL_SCENES_YELP` environment variable.
