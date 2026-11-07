# Proposed copy and design changes for the atlas (`website/`)

Status: the copy below (one-sentence description, About intro, family subtitles, dimension descriptions and end labels, legend notes, year caution, method text and footer with AI disclosure) has been applied to `website/src` and is live once the Pages workflow runs. Not applied: the design changes (artwork, type, palette, logo), the choice of default view, and the inconsistencies listed below. The wording reuses the manuscript text (`overleaf/my_draft.tex`) and the README.

**One-sentence description** (page title, masthead, README line 1). [`App.tsx` masthead and h1, `about.tsx` lead]
> A national map of what local venues, from tattoo studios to churches, say about the cultural character of a place, scored on the 15 dimensions of Scenes Theory, 2015–2021.

**First paragraph of About**, replacing "A different lens on neighborhoods." and the "signals" sentence. [`about.tsx`]
> Scenes Theory holds that culture is a system of symbols and meanings expressed in everyday activities and organizations. A cluster of tattoo parlors and piercing studios suggests a more transgressive place; a cluster of elementary schools, community centers and playgrounds suggests a more neighborly and local one. This atlas shows how venues score on the 15 dimensions of the theory, for about 31,000 U.S. ZIP code areas, each year from 2015 to 2021. The scores describe the venues of an area, not the people who live there.

**Family subtitles**, shown under each family picture and name. [`App.tsx`, `about.tsx`]
- Theatricality: styles of public performance and self-presentation.
- Authenticity: what makes a place or an identity feel genuine or fake.
- Legitimacy: the principles by which ways of life are judged right or wrong.

**Dimension descriptions.** Replace the descriptions in `dimensions.ts` with the "What it emphasizes" column of the README Schema table, and the generic "Lower expression / Higher expression" legend labels with each dimension's own "Lower scores / Higher scores" pair (for example "More ordinary" to "More glamorous"). The README table is taken from Table 1 of the manuscript, so the site, README and `docs/CODEBOOK.md` can all be generated from one source.

**Legend note**, replacing "Equal-width classes on the full 2–4 range, centered on the theoretical neutral 3" and the z-score sentence. [`Legend.tsx`, `App.tsx`]
> Scores run from 1 to 5; 3 means neutral, and most areas lie close to 3. **Absolute** (the default): seven equal-width classes from 2 to 4, so pale means near neutral. **Relative**: the chosen dimension and year are compared across the areas on screen; the bands mark ±0.5, ±1 and ±2 standard deviations from their average. Hatched areas rest on fewer than 10 venues.

Dimension end labels: in the Absolute view use each dimension's own pair ("More ordinary" to "More glamorous"); in the Relative view label the ends "Lower than other areas" and "Higher than other areas".

**Check before using.** In the default Absolute view, the middle class (2.86–3.14) holds 39–94% of ZIP areas depending on the dimension (73% for Neighborliness, 2021), and most coloured areas rest on fewer than 10 venues; among areas with at least 50 venues, 94% are pale. By default the map therefore mostly colours small, noisy areas. Decide whether to make Relative the default, narrow the absolute range, or grey out areas with fewer than 10 venues. A new color scheme (design item 4) does not fix this.

**Year caution**, near the timeline. [`YearTimeline.tsx`]
> A venue counts as active from its first to its last review. Year-to-year changes can therefore reflect reviewing habits as well as openings and closings, and 2021 covers only January to September.

**About, how it is built.** Use the README "Method" paragraph and the five steps. In the pipeline cards, say what the Yelp step is ("Yelp categories hand-coded for the 15 dimensions") and what the mapping does ("each Google category takes the scores of its most similar Yelp category"). Replace "Five geographic products" with one line about what H3, ZCTA and tract are (the README Data section).

**Footer, both pages.** [`about.tsx`, `App.tsx`]
> Interface, artwork and parts of the code were produced with AI tools (Codex, Claude) under the authors' direction; the README describes how. Venue data: Google Places, via the UCSD McAuley Lab Google Local Reviews (2021) dataset. Data: CC BY 4.0. Funding: CNPq.

If any generated artwork stays, add "Artwork: AI-generated" under it.

## Inconsistencies to settle

- Classing: `about.tsx` says "seven equally populated classes", the code uses equal-width classes (Absolute) or z-score bands (Relative, fixed cuts at ±0.5, ±1 and ±2 standard deviations in `stats.ts`), and the hero figure and older text say "quantile classes". Say which each view and figure uses. `quantileBreaks` in the code looks unused.
- The opening hexagon layer is H3 resolution 4 (`scripts/prepare_hex.py`), which is not a released product; the README hero image (`docs/img/atlas-neighborliness-2021.jpg`, identical to `website/public/figures/hero.jpg`) shows it. `about.tsx` says the explorer shows the ZCTA product. The hexagon `n_categories` is the largest child-cell count, not a distinct count.
- Project name: "Database", "Atlas" and "dataset" are all in use. Pick one (this also decides the `CITATION.cff` title).
- `CITATION.cff` has placeholder author names and a title that differs from the README BibTeX.
- Mapping citation: `data/README.md` and `docs/CODEBOOK.md` credit the ASONAM 2024 paper; the README and manuscript credit the JISA 2025 paper.
- `docs/CODEBOOK.md`: line 87 says boundaries are not reconciled across vintages, while the README and manuscript say all years use the 2025 boundaries; lines 83, 94 and 106 point to a README section that does not exist and contain "before public release" notes; the example row (Glamour 4.1, Corporateness 2.4) is not possible in this data.
- `docs/RELIABILITY.md` compares errors with a pooled standard deviation of 0.21. Within a dimension, across ZCTAs with at least 50 venues, the spread is about 0.05.
- Possible mapping errors in frequent categories: "Coffee shop" is matched to "Beverage Store" and "Clothing store" to "Clothing Rental" in the released mapping, while most alternative models choose "Coffeeshops" and other clothing categories.
- The single source for dimension text (README table, CODEBOOK, `dimensions.ts`) does not exist yet; generating all three from Table 1 of the manuscript is a task, not a fact.

## Design

The look reads as generic AI output mainly because of the artwork, the type and the palette. In order of value for the effort:

1. Replace most generated illustrations (cards, pipeline, hero desk, postmark, rail vignette, ornaments) with the project's own material: the map figures in `results/figures`, the pipeline and mapping diagrams, and the Chicago Loop word-cloud hexagons. This is the largest single change.
2. Keep at most the three family images, and redo the Legitimacy one (a courthouse suggests the `State` dimension, which belongs to Authenticity).
3. Remove the fake-print effects (text-shadow misregistration, grain overlay, offset shadows, all-caps poster headlines). Use one plainer typeface for labels.
4. Replace the teal-to-vermilion map ramp with a published diverging scheme such as ColorBrewer BrBG or PuOr (this changes the look only; the 2–4 classing issue above is separate).
5. Show the logo once, as a plain wordmark or the hexagon-map motif.
6. Drop the decorative interface habits: letter-spaced eyebrows, "·" separators, arrows on internal links, slogan headings ending in a period.
7. Open About with one real annotated map (for example Transgression in one city, with the venue types that drive it) instead of the hero desk.

Not recommended yet: a full redesign or a cleanup of `paper.css` before the goals and the audience are settled.
