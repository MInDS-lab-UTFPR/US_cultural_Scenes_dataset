# U.S. Cultural Scenes dataset — Codebook

This document explains the variables in the public U.S. Cultural Scenes dataset in plain language. It is intended for users who want to understand and use the data without reading the processing code.

## What the scores measure

The atlas measures **cultural characteristics expressed by the observed amenity environment** of a place. It does not measure the culture, ethnicity, identity, beliefs, or preferences of the people who live there.

Each geography-year record contains 15 dimensions from Scenes Theory. The original coding framework assigns amenity categories values on a **1–5 scale**:

- **1–2:** opposes or weakly expresses the dimension
- **3:** neutral
- **4–5:** affirms or strongly expresses the dimension

The atlas averages these scores across the categories associated with a venue and then across venues active within a geographic area and year. The released geographic scores therefore remain on the same general 1–5 scale.

## Core variables

| Variable | Type | Description | Interpretation / caution |
|---|---|---|---|
| `geo_id` | string | Geographic identifier | Meaning depends on product: H3 index, ZCTA code, or 11-digit Census tract FIPS. Keep as text so leading zeros are not lost. |
| `year` | integer | Reference year | 2015–2021 (2021 covers January to September only). |
| `n_venues` | integer | Number of venues considered active in the geography-year | Higher values generally support more stable estimates. |
| `n_categories` | integer | Number of distinct Google Places categories among active venues | Describes amenity-category diversity, not the number of venues. |

## The 15 Scenes dimensions

### Theatricality — styles of seeing and being seen

| Variable | Plain-language meaning | A higher value suggests the amenity environment more strongly expresses… |
|---|---|---|
| `Glamour` | Dazzling, prestigious, stylish, or seductive display | glamorous forms of presentation and attraction |
| `Neighborliness` | Warm, intimate, face-to-face social interaction | community closeness and interpersonal familiarity |
| `Transgression` | Challenging conventional styles, behavior, or appearance | resistance to conventional norms or mainstream presentation |
| `Formality` | Ritualized, rule-governed, ceremonial presentation | formal codes of dress, conduct, or interaction |
| `Exhibitionism` | Self-display and being noticed by others | visibility, display, and attention to the self as an object of observation |

### Authenticity — what is treated as genuine or “the real thing”

| Variable | Plain-language meaning | A higher value suggests the amenity environment more strongly expresses… |
|---|---|---|
| `Locality` | Rootedness in a particular local place | local identity, local rootedness, and place-specific character |
| `Ethnicity` | Cultural authenticity associated with ethnic traditions and practices | ethnic cultural symbolism in amenities; **not the ethnicity of residents** |
| `State` | Authenticity associated with nation/state institutions, symbols, or identity | national/state institutional identity; **this is not a U.S. state identifier** |
| `Corporateness` | Authenticity associated with large organizations, brands, and standardized corporate forms | corporate or globally recognizable organizational identity |
| `Rationality` | Reason, knowledge, expertise, or intellectual activity as a source of authenticity | rational, expert, knowledge-oriented forms of identity |

### Legitimacy — what provides a basis for judging actions as appropriate or worthwhile

| Variable | Plain-language meaning | A higher value suggests the amenity environment more strongly expresses… |
|---|---|---|
| `Tradition` | Authority grounded in established customs and the past | continuity, inherited practice, and traditional authority |
| `Self-Expression` | Originality, creativity, and doing things in one's own way | individuality, creativity, and non-routine personal expression |
| `Charisma` | Authority associated with exceptional leaders, stars, or admired figures | charismatic or celebrity-based authority |
| `Egalitarian` | Equal respect, reciprocity, and universal treatment | egalitarian norms and equal-status interaction |
| `Utilitarian` | Practical usefulness, efficiency, and goal-oriented action | instrumental, efficient, outcome-oriented activity |

## How one geographic score is created

For a given geography and year:

1. Each Google Places category is linked to a 15-dimensional Scenes vector using the semantic transfer pipeline.
2. A venue with multiple non-generic categories receives the mean of those category vectors.
3. A venue is considered active in a year when the year falls between its first and last observed review year, inclusive.
4. The geography-year score for each Scenes dimension is the mean across active venues.

This means that venues—not individual reviews—are the units averaged when creating the geographic scene profile.

## Geographic products

| Product | `geo_id` meaning | Best suited for | Important caution |
|---|---|---|---|
| H3 r6 | H3 resolution-6 cell | Broad uniform-grid comparisons | Coarser spatial detail |
| H3 r7 | H3 resolution-7 cell | General-purpose uniform-grid analysis | Requires H3-aware GIS/software to map directly |
| H3 r8 | H3 resolution-8 cell | Fine-grained spatial analysis | Many cells have fewer venues; file is large |
| ZCTA | Census ZIP Code Tabulation Area | Accessible mapping and joins with many public datasets | ZCTAs are not identical to USPS ZIP codes |
| Census tract | 11-digit tract FIPS | Detailed joins with Census/ACS data | Preserve `geo_id` as text to keep leading zeros |

## Recommended minimum checks before analysis

For a straightforward first analysis:

1. Choose and report an explicit `n_venues` threshold (the README validation section uses 50 venues per ZCTA-year for the temporal analysis).
2. Keep `n_venues` and inspect its distribution.
3. Do not interpret `Ethnicity` as resident ethnic composition or `State` as a geographic state code.
4. Do not interpret the scene scores as percentages or survey responses.
5. When comparing years, remember that venue activity is inferred from first/last review years and all years use the same 2025 TIGER/Line boundaries, so changes between years reflect venues, not boundary changes.
6. When comparing small areas, consider using a stricter `n_venues` threshold (for example 50 or more) if your conclusions are sensitive to small numerical differences.

## Missing rows and missing values

A geography-year with no venue classified as active is absent from the table rather than represented by a zero-filled row.

A row that is present has all 15 scene scores: they are averages over at least one active venue, so no score is missing within a present row.

## Interpretation example

Take ZCTA 28722 in 2016 (73 active venues), whose `Glamour` is 2.91 and whose `Charisma` is 3.08. Scores lie close to 3 and spread little across areas, so read them against other areas: among the ZCTAs with at least 50 venues in 2016, `Glamour` has median 3.02 and standard deviation 0.06, so 2.91 is about two standard deviations below the median (4th percentile), while `Charisma` 3.08 is close to its median of 3.10.

A defensible interpretation is:

> The observed amenity mix in that area and year expresses a clearly weaker glamorous signal than most comparable areas, and an ordinary charismatic signal.

Do **not** interpret this as a statement about the personalities, beliefs, or identities of residents.

## Sources

- Silver, D. & Clark, T. N. (2016). *Scenescapes: How Qualities of Place Shape Social Life*. University of Chicago Press.
- Gubert, F. R., Santos, G. H., Delgado, M., Silver, D., & Silva, T. H. (2025). “Urban Cultural Signature with Web Data: A Case Study with Google Places Venues.” *Journal of Internet Services and Applications*, 16(1), 388–406. https://doi.org/10.5753/jisa.2025.5155
- Earlier use: Gubert, F. R., et al. (2024). “Culture Fingerprint: Identification of Culturally Similar Urban Areas Using Google Places Data.” *ASONAM 2024*, LNCS 15212, Springer. https://doi.org/10.1007/978-3-031-78538-2_25

