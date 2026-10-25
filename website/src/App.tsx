import { useEffect, useState } from "react";
import { dimensions, families } from "./dimensions";
import { loadAssets, loadYear, type Assets, type YearData } from "./data";
import MapView from "./MapView";
import Brand from "./Brand";
import YearTimeline from "./YearTimeline";
import { mapThemeFor, recolor, useNarrow } from "./theme";
const defaultYears = [2015, 2016, 2017, 2018, 2019, 2020, 2021];
export default function App() {
  const [assets, setAssets] = useState<Assets | null>(null),
    [data, setData] = useState<YearData>({}),
    [year, setYear] = useState(2021),
    [dimensionName, setDimension] = useState("Neighborliness"),
    [selected, setSelected] = useState<string | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  const narrow = useNarrow();
  const dimension = recolor(dimensions.find((d) => d.name === dimensionName)!);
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
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, []);
  const row = selected ? data[selected] : undefined,
    score = row?.scores[dimensionIndex];
  return (
    <div
      className="atlas"
      style={{ "--accent": dimension.high } as React.CSSProperties}
    >
      <header className="topbar">
        <Brand />
        <nav className="dimension-menu" aria-label="Cultural dimension">
          {families.map((family, i) => (
            <div
              className="family"
              key={family}
              role="group"
              aria-label={family}
            >
              <div className="family-title">{family}</div>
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
          <div className="eyebrow">A DATABASE OF EVERYDAY PLACES</div>
          <h1>
            The cultural
            <br />
            character of place.
          </h1>
          <p className="intro">
            Explore the signals expressed by local amenities across the United
            States.
          </p>
          <div className="dimension-description">
            <h2>{dimension.name}</h2>
            <p>{dimension.description}</p>
          </div>
          <a
            className="about-link"
            href={`${import.meta.env.BASE_URL}about.html`}
            target="_blank"
            rel="noopener noreferrer"
          >
            About the research <span aria-hidden="true">↗</span>
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </aside>
        <section className="legend" aria-label="Score color legend">
          <div className="legend-heading">
            <strong>{dimension.name}</strong>
            <span>SCENE SCORE</span>
          </div>
          <div
            className="gradient"
            style={{
              background: `linear-gradient(to right,${dimension.low},${dimension.neutral},${dimension.high})`,
            }}
          >
            {score != null && !loading && (
              <i
                className="gradient-mark"
                style={{
                  left: `${Math.max(0, Math.min(1, (score - 2) / 2)) * 100}%`,
                }}
              />
            )}
          </div>
          <div className="legend-ticks">
            <span>≤2</span>
            <span>2.5</span>
            <strong>3</strong>
            <span>3.5</span>
            <span>≥4</span>
          </div>
          <div className="legend-captions">
            <span>Lower expression</span>
            <span>Neutral</span>
            <span>Higher expression</span>
          </div>
          <p>
            <i /> No data <span>Colors saturate beyond 2–4.</span>
          </p>
        </section>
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
            <h2>{selected}</h2>
            <div className="selected-score">
              <span>{dimension.name}</span>
              <strong>
                {loading ? "…" : score == null ? "No data" : score.toFixed(2)}
              </strong>
            </div>
            {!loading && score != null && (
              <>
                <p>
                  {score >= 3 ? "+" : ""}
                  {(score - 3).toFixed(2)} from neutral ·{" "}
                  {row!.n_venues.toLocaleString()} venues
                </p>
                <p>{row!.n_categories.toLocaleString()} amenity categories</p>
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
          onChange={setYear}
          onPrefetch={(y) => {
            if (assets) void loadYear(y, assets.manifest).catch(() => {});
          }}
        />
        <div className="map-caption">
          UNITED STATES{" "}
          <span>
            ZIP CODE AREAS · {year} ·{" "}
            {loading
              ? "LOADING…"
              : `${Object.keys(data).length.toLocaleString()} AREAS`}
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
