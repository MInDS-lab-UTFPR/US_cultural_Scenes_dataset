import { useEffect, useMemo, useState } from "react";
import { dimensions, families, familyBlurbs } from "./dimensions";
import {
  loadAssets,
  loadSeries,
  loadSummary,
  loadGeometry,
  loadHexYear,
  loadYear,
  type Assets,
  type Series,
  type Summary,
  type YearData,
} from "./data";
import MapView from "./MapView";
import Brand from "./Brand";
import YearTimeline from "./YearTimeline";
import Legend from "./Legend";
import Sparkline from "./Sparkline";
import { buildClasses, percentileOf, classIndex, meanAndSd } from "./stats";
import { mapThemeFor, recolor, useNarrow } from "./theme";
const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"],
    v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};
const defaultYears = [2015, 2016, 2017, 2018, 2019, 2020, 2021];
export default function App() {
  const [assets, setAssets] = useState<Assets | null>(null),
    [data, setData] = useState<YearData>({}),
    [hexData, setHexData] = useState<YearData>({}),
    [generalized, setGeneralized] = useState(true),
    [absolute, setAbsolute] = useState(true),
    [year, setYear] = useState(2021),
    [dimensionName, setDimension] = useState(() => {
      const wanted = new URLSearchParams(location.search).get("dimension");
      return dimensions.some((d) => d.name === wanted)
        ? wanted!
        : "Neighborliness";
    }),
    [selected, setSelected] = useState<string | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const [summary, setSummary] = useState<Summary | null>(null),
    [series, setSeries] = useState<Series | null>(null);
  const narrow = useNarrow();
  const dimension = useMemo(
    () => recolor(dimensions.find((d) => d.name === dimensionName)!),
    [dimensionName],
  );
  const dimensionIndex =
    assets?.manifest.dimensions.indexOf(dimensionName) ?? -1;
  useEffect(() => {
    let active = true;
    loadAssets()
      .then((a) => {
        if (active) {
          setAssets(a);
          setError("");
        }
      })
      .catch((e) => {
        if (active) {
          setError(e.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [retry]);
  const manifest = assets?.manifest;
  useEffect(() => {
    if (!manifest) return;
    let active = true;
    loadGeometry(manifest)
      .then(
        (geometry) => active && setAssets((a) => (a ? { ...a, geometry } : a)),
      )
      .catch((e) => {
        if (active) {
          setError(e.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [manifest, retry]);
  useEffect(() => {
    if (!assets) return;
    let active = true;
    setLoading(true);
    setError("");
    setData({});
    loadYear(year, assets.manifest)
      .then((rows) => {
        if (active) {
          setData(rows);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (active) {
          setError(e.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [assets, year, retry]);
  useEffect(() => {
    let active = true;
    loadSummary()
      .then((s) => active && setSummary(s))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!assets?.hexes) return;
    let active = true;
    loadHexYear(year)
      .then((rows) => active && setHexData(rows))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [assets, year]);
  useEffect(() => {
    let active = true;
    setSeries(null);
    if (selected)
      loadSeries(dimensionName)
        .then((s) => active && setSeries(s))
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [selected ? dimensionName : null, !!selected]);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  const row = selected ? data[selected] : undefined,
    score = row?.scores[dimensionIndex];
  const zip = useMemo(
    () =>
      buildClasses(
        Object.values(data).map((r) => r.scores[dimensionIndex]),
        dimension,
        absolute,
      ),
    [data, dimensionIndex, dimension, absolute],
  );
  const hex = useMemo(
    () =>
      buildClasses(
        Object.values(hexData).map((r) => r.scores[dimensionIndex]),
        dimension,
        absolute,
      ),
    [hexData, dimensionIndex, dimension, absolute],
  );
  const { sorted, classes } = zip;
  const zipStats = useMemo(() => meanAndSd(sorted), [sorted]);
  const showHex = generalized && !!assets?.hexes && !!hex.classes;
  const legendLayer = showHex ? hex : zip;
  const percentile =
    score != null && sorted.length ? percentileOf(score, sorted) : null;
  const meanSeries = summary?.mean[dimensionName];
  return (
    <div
      className={`atlas ${selected ? "has-selection" : ""}`}
      style={{ "--accent": dimension.high } as React.CSSProperties}
    >
      <header className="topbar">
        <Brand />
        <p className="masthead-tag">Scenes Theory scores for U.S. places, 2015–2021</p>
        <a
          className="about-link"
          href={`${import.meta.env.BASE_URL}about.html`}
          target="_blank"
          rel="noopener noreferrer"
        >
          About the research <span aria-hidden="true">↗</span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </header>
      <main>
        <div className="maps">
          {assets &&
            (["main", "alaska", "hawaii"] as const).map((region) => (
              <MapView
                key={`${region}-${narrow}`}
                theme={mapThemeFor(narrow)}
                region={region}
                assets={assets}
                data={data}
                dimension={dimension}
                classes={classes}
                hexData={hexData}
                hexClasses={hex.classes}
                onZoomMode={setGeneralized}
                dimensionIndex={dimensionIndex}
                year={year}
                selected={selected}
                onSelect={setSelected}
                onError={setError}
              />
            ))}
        </div>
        <div className="rail">
        <aside className="info-card">
          <div className="eyebrow">What venues say about places</div>
          <h1>
            The cultural
            <br />
            character of place.
          </h1>
          <p className="intro">
            A cluster of tattoo studios suggests a more transgressive place; a
            cluster of schools and playgrounds, a more neighborly one. This map
            scores the venues of about 31,000 U.S. ZIP code areas on the 15
            dimensions of Scenes Theory. Scores describe venues, not residents.
          </p>
        <nav className="dimension-menu" aria-label="Cultural dimension">
          {families.map((family, i) => (
            <div
              className="family"
              key={family}
              role="group"
              aria-label={family}
            >
              <div className="family-title">{family}</div>
              <div className="family-blurb">{familyBlurbs[i]}</div>
              <div className="family-options">
                {dimensions
                  .filter((d) => d.family === i)
                  .map((d) => (
                    <button
                      key={d.name}
                      aria-pressed={dimensionName === d.name}
                      className={dimensionName === d.name ? "active" : ""}
                      onClick={() => setDimension(d.name)}
                    >
                      {d.name}
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </nav>

          <div className="dimension-description">
            <h2>{dimension.name}</h2>
            <p>{dimension.description}</p>
            <p className="dimension-ends">
              Lower: {dimension.lowLabel} · Higher: {dimension.highLabel}
            </p>
          </div>
        </aside>
        <Legend
          name={dimension.name}
          sorted={legendLayer.sorted}
          breaks={legendLayer.classes?.breaks ?? []}
          colors={legendLayer.classes?.colors ?? []}
          absolute={absolute}
          lowLabel={dimension.lowLabel}
          highLabel={dimension.highLabel}
          onMode={setAbsolute}
          scope={
            showHex
              ? "Hexagons of about 1,800 km²; zoom in for ZIP areas"
              : "ZIP code areas"
          }
          score={loading || score == null ? null : score}
          note={
            meanSeries
              ? `National mean ${meanSeries[meanSeries.length - 1].toFixed(2)} in ${summary!.years[summary!.years.length - 1]}, ${meanSeries[0].toFixed(2)} in ${summary!.years[0]}.`
              : undefined
          }
        />
        <p className="ai-note">
          Interface, artwork and parts of the code were produced with AI tools
          under the authors’ direction; see the README. Venue data: Google
          Places, via the UCSD McAuley Lab Google Local Reviews (2021).
        </p>
        {!selected && (
          <section className="rail-guide" aria-label="What you can do">
            <h2>What you can do</h2>
            <ul>
              <li>
                <b>Pick a dimension</b> above to recolor the map.
              </li>
              <li>
                <b>Click any area</b> for its score, national rank and trend
                since 2015.
              </li>
              <li>
                <b>Scroll or zoom</b> to move from regional hexagons to ZIP
                code areas.
              </li>
              <li>
                <b>Scrub or play the years</b> along the ruler below the map.
              </li>
              <li>
                <b>Switch Absolute / Relative</b> to compare against the
                neutral score of 3 or against the other areas.
              </li>
              <li>
                <b>Read changes over time with care.</b> A venue counts as
                active from its first to its last review, and 2021 ends in
                September.
              </li>
            </ul>
          </section>
        )}
        {!selected && (
          <img
            className="rail-vignette"
            src={`${import.meta.env.BASE_URL}art/rail-vignette.png`}
            alt=""
            width={680}
            height={460}
          />
        )}
        {selected && (
          <section className="selection-card" aria-label="Selected area">
            <button
              className="close"
              aria-label="Close selected area"
              onClick={() => setSelected(null)}
            >
              ×
            </button>
            <div className="eyebrow">SELECTED AREA · {year}</div>
            <h2>ZIP {selected}</h2>
            <div className="selected-score">
              <span>
                {!loading && score != null && classes && (
                  <i
                    className="swatch"
                    style={{
                      background: classes.colors[classIndex(score, classes.breaks)],
                    }}
                  />
                )}
                {dimension.name}
              </span>
              <strong>
                {loading ? "…" : score == null ? "No data" : score.toFixed(2)}
              </strong>
            </div>
            {!loading && score != null && (
              <>
                <dl className="selected-facts">
                  <dt>Difference from neutral</dt>
                  <dd>
                    {score >= 3 ? "+" : ""}
                    {(score - 3).toFixed(2)}
                  </dd>
                  {percentile != null && (
                    <>
                      <dt>National rank</dt>
                      <dd>{ordinal(Math.round(percentile))} percentile</dd>
                    </>
                  )}
                  {!absolute && zipStats.sd > 0 && (
                    <>
                      <dt>Relative z-score</dt>
                      <dd>{((score - zipStats.mean) / zipStats.sd).toFixed(2)} σ</dd>
                    </>
                  )}
                  <dt>Venues</dt>
                  <dd>{row!.n_venues.toLocaleString()}</dd>
                  <dt>Amenity categories</dt>
                  <dd>{row!.n_categories.toLocaleString()}</dd>
                </dl>
                {series && selected && series.values[selected] && (
                  <Sparkline
                    years={series.years}
                    values={series.values[selected]}
                    year={year}
                    mean={meanSeries}
                  />
                )}
                {row!.n_venues < 10 && (
                  <p className="small-sample">
                    Small sample: fewer than 10 venues. This flag is
                    informational, not a validated reliability cutoff.
                  </p>
                )}
              </>
            )}
          </section>
        )}
        </div>
        <YearTimeline
          years={assets?.manifest.years ?? defaultYears}
          year={year}
          busy={loading}
          onChange={setYear}
          onPrefetch={(y) => {
            if (assets) void loadYear(y, assets.manifest).catch(() => {});
          }}
        />
        <div className="map-caption">
          <b>United States</b>
          <span>
            {showHex ? "HEXAGON OVERVIEW" : "ZIP CODE AREAS"} ·{" "}
            <em>{year}</em> ·{" "}
            {loading
              ? "LOADING…"
              : `${Object.keys(data).length.toLocaleString()} ZIP AREAS`}
          </span>
        </div>
        <div className="status" role="status" aria-live="polite">
          {loading && !error && (
            <span>Loading {assets ? year : "the database"}…</span>
          )}
        </div>
        {error && (
          <div className="error-panel" role="alert">
            <strong>Unable to load the database</strong>
            <p>{error}</p>
            <button
              onClick={() => {
                setError("");
                setLoading(true);
                setRetry((n) => n + 1);
              }}
            >
              Retry
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
