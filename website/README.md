# Cultural Scenes dataset — local map

Vite + React + TypeScript, with MapLibre GL JS. Defaults to Neighborliness in 2021. No account, map API key, or running application backend is required. No deployment is performed by these commands.

## Setup

Use Node 22 LTS (Node 20.19+ also works), npm, and the repository's Python environment with DuckDB and its spatial extension. From the repository root:

```sh
cd website
npm ci
../.venv/bin/python scripts/prepare_data.py
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173). For Python environments without the spatial extension, install it once with `INSTALL spatial` in DuckDB; preparation uses `LOAD spatial`.

Required local inputs:

- `data/processed/real/urban_scenes_zcta.parquet`
- `data/external/tiger2025/zcta.zip`
- `data/external/tiger2025/state.zip`

These are existing pipeline outputs/caches, not downloaded automatically. Preparation downloads the Natural Earth populated places GeoJSON once into `.data-cache/`; internet is needed for that first run. Mapshaper (installed by npm) simplifies shared ZCTA borders with `weighted 0.5% keep-shapes` and 0.0001-degree precision. Allow several GB of RAM and several minutes for full-resolution TIGER processing. Geometry simplification is for display only; scores are not recomputed.

The exporter validates unique area/year keys, five-digit strings, 15 finite scores in the theoretical 1–5 range, and a boundary match for every released area. It writes actual aggregate values without rounding to seven annual files, plus geometry, states, city labels, and a manifest. It never exports source venues, reviews, or identifiers. Generated assets and intermediate geometry are gitignored. Do not replace missing data with toy scores.

## Development and checks

```sh
npm test
npm run build
npm run preview
```

The atlas is published with GitHub Pages at https://minds-lab-utfpr.github.io/US_cultural_Scenes_dataset/ by `.github/workflows/pages.yml` (on pushes to `main` that touch `website/`, or by running the workflow manually). One-time setup: in the repository settings, Pages, set the source to GitHub Actions. The workflow builds with `SITE_BASE=/US_cultural_Scenes_dataset/` and reads the display data from the R2 bucket. The production build is static. `SITE_BASE=/repository-name/ npm run build` builds for a GitHub Pages project subpath. The default relative base also supports deployment under a subdirectory.

`VITE_DATA_BASE_URL=https://your-data-domain/atlas/v1/ npm run build` switches the asset origin (the atlas currently reads its ZCTA display copy from an R2 bucket; the citable dataset is the Zenodo record, doi:10.5281/zenodo.23645534). That location must expose `manifest.json` and its referenced files with browser CORS access. The About page links the Zenodo record; there is no automatic Zenodo or GitHub publishing integration.

## Data contract and behavior

The manifest lists dimensions in source column order, years, geometry/context paths, annual paths, provenance, and boundary vintage. Each annual JSON is keyed by five-character ZCTA identifier. Values contain `scores` (in manifest dimension order), `n_venues`, and `n_categories`. Geometry uses the `geo_id` property as its stable MapLibre feature ID. An absent area/year is missing, not zero.

React owns year, dimension, pinned area, and loading/error state. Map components retain independent cameras, cache static geometry, and apply scores via feature state. Annual requests are cached; stale responses cannot overwrite the current selection. Hover details use DOM text nodes, not HTML interpolation.

Colors interpolate linearly from a dimension's low color at 2 through a common neutral at 3 to its high color at 4. Scores beyond the limits saturate; details retain original values. Fewer than ten venues is an informational flag, not a validated threshold. Scores describe amenities, not residents.

Desktop targets are 1440×900 and 1280×720. Narrow screens retain a minimum-width desktop layout; a dedicated mobile experience is deferred. City labels and map fonts use local/system rendering. A muted OpenStreetMap raster basemap loads online tiles beneath the scene colors; the data and local context remain usable if tiles fail. All states and DC are included; territories are excluded. Alaska and Hawaii are separate geographic maps, not relocated polygons.

## Provenance and licenses

- Scene data: the aggregated ZCTA panel of the released dataset (display copy), 2015–2021; CC BY 4.0 as documented in the repository.
- Boundaries: U.S. Census Bureau, 2025 TIGER/Line ZCTA520 and states.
- Labels: Natural Earth, public-domain populated places; fetched from the Natural Earth vector repository. Only U.S. places with scale rank ≤4 are included.
- Application code: repository MIT license. Paper metadata comes from the manuscript. Unreleased publication/DOI links are intentionally absent.

The map groups outlined dimension buttons into Theatricality, Authenticity, and Legitimacy. The unbordered brand uses `public/logo.png` on both pages, and both HTML entry points use `public/favicon_scenes.png`. The vertical year timeline supports dragging, clicking year labels, up/down buttons, arrow keys, Home/End, and wheel/trackpad scrolling. About the research opens `about.html` in a new tab within the same app. Both HTML entry points are included in production builds, including GitHub Pages subpaths. All seven annual datasets are available; the map caption reports the loaded area count, and focusing or hovering a year prefetches its data.

This first iteration uses simplified GeoJSON. Large H3 layers can move to PMTiles independently of the React controls, but that conversion is outside this version.

For a subpath build, use the same base in preview: `npm run preview -- --base /atlas/`. Browser checks use `npm run test:browser` after starting the dev server on port 5174 (or set `ATLAS_URL`). Install browsers once with `npx playwright install chromium firefox`. The real-map test explicitly skips environments without WebGL2; the missing-assets and WebGL fallback tests still run. Firefox on this headless machine lacks a usable GL driver, so its full rendering check requires a GPU-enabled desktop.

Use `../.venv/bin/python scripts/prepare_data.py --reuse-geometry` for data-only refreshes after initial preparation. Geometry IDs are revalidated before reuse. Exceptionally small shapes that collapse during simplification/rounding are restored from the original Census geometry.

## Verification results

Verified locally on Node 20.19.6 with real release-candidate data:

- All 32,083 ZCTA identifiers matched, with all geometry retained; 51 state/DC boundaries and all seven expected years validated.
- 19 Vitest checks passed. Playwright: eight passed, two explicitly skipped because headless Firefox cannot create WebGL2 on this machine. Chromium exercised all 15 dimensions, all seven years, area details, pin/dismiss, timeline dragging/wheel/keyboard/buttons and bounds, basemap tile loading/failure with fixtures, and both desktop sizes. Both browsers exercised missing-assets and unavailable-WebGL fallbacks and the direct research-page route. Annual area counts are checked against every year’s actual data file.
- The static production build was verified under `/database/`, including logo images, favicon, research return link, and year timeline, with basemap requests intercepted by a fixture. Scene data remains local; online basemap tiles are the intentional external runtime dependency. One headless Chromium measurement: 1.56 seconds to data/control readiness; 54 ms from a dimension click to the next two animation frames. These are local measurements, not guarantees for remote hosting or slower devices.
- Simplified ZCTA geometry is approximately 12.8 MB; annual score files are 7.2–9.0 MB each. Full generated browser data totals approximately 69 MiB. Geometry preparation removes its large raw intermediate after successful completion.

## Basemap

The default raster tile URL is `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, with visible OpenStreetMap attribution. `VITE_BASEMAP_TILE_URL` can select a compatible XYZ endpoint at build time. The default endpoint requires normal online browser caching and referers; do not bulk download or prefetch basemap tiles. See [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/). Automated browser tests intercept provider requests and use a local in-memory PNG fixture, including simulated failures, so they do not fetch community-hosted tiles. Local city labels provide additional context when tiles are unavailable.

## Theme

The app uses a single visual theme, **Paper & Ink**: blue-black, vermilion, and faded teal inks on unbleached stock, with Anton/Alfa Slab One headlines and Source Serif 4 text. Design tokens (color, type, spacing, radius, shadow, motion) are CSS variables in `src/themes/paper.css`; shared component rules are in `src/themes/themed.css`; score and map colors are in `src/theme.ts`. Layout is single-column below 860px.

Alternative themes (Classic, Art Deco) with a theme switcher, and the Almanac / Signal / Placard variants, live on the `templates` branch.

## Hexagon overview and series data

Two extra preparation steps feed the national overview and the selection sparkline (both read the same released panels as `prepare:data`):

```
python website/scripts/prepare_hex.py      # hex4.geojson + hex4-<year>.json (H3 r6 aggregated to r4, venue-weighted)
python website/scripts/prepare_series.py   # summary.json + series/<dimension>.json
```

Below zoom 4.8 the map draws the hexagons so area does not dominate; zooming in switches to ZIP code areas. Both steps are optional: without them the app falls back to ZIP areas and omits the sparkline.
