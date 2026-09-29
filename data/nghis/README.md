# NHGIS population extract

`nghis_population_us_csv.zip` is the locally supplied IPUMS NHGIS extract used
for the multiscale population check in `notebooks/01_geographic_coverage.ipynb`.
The archive is excluded from Git because NHGIS's terms prohibit redistribution
without permission. Keep the ZIP at this path to run the notebook's comparison.

The archive includes state, county, census tract, and ZCTA CSV tables and
codebooks. The notebook uses county, ZCTA, and tract tables from the 2021
American Community Survey five-year data (2017–2021; NHGIS dataset `ds254`).
It reads `AON4E001`, the total-population estimate, and joins `TL_GEO_ID` to
the corresponding `county_code`, `zipcode`, or `tract` field in the POI
checkpoint. The notebook compares unique POI counts with population for
occupied geographies in the 50 states and DC, and reports Spearman correlation
and the fitted log–log slope. This is a count association, not a
population-adjusted POI density measure. The extract has no H3 population
estimates, so the comparison does not include H3 cells.

Connecticut's 2025 tract IDs use nine planning regions as county equivalents,
while this 2017–2021 ACS extract uses the former eight counties. For its county
and tract comparisons, the notebook spatially matches Connecticut POIs to
the official 2020 Census tract boundaries, cached as
`data/processed/real/tl_2020_09_tract.zip`. It derives the ACS county ID from
the matched tract. The processed POI and released tract identifiers remain
in their original 2025 geography.

NHGIS citation requested by the extract's codebook:

> IPUMS National Historical Geographic Information System: Version 21.0
> [dataset]. Minneapolis, MN: IPUMS. 2026. https://doi.org/10.18128/D050.V21.0

The archive also contains NHGIS codebooks with field definitions and the
extract's terms of use. See [IPUMS NHGIS documentation](https://www.nhgis.org/documentation/tabular-data).
