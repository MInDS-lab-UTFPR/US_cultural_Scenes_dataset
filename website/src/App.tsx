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
import { app as t } from "./copy";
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
        <p className="masthead-tag">{t.mastheadTag}</p>
        <a
          className="about-link"
          href={`${import.meta.env.BASE_URL}about.html`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.aboutLink} <span aria-hidden="true">↗</span>
          <span className="sr-only">{t.aboutLinkSr}</span>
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
          <div className="eyebrow">{t.eyebrow}</div>
          <h1>
            {t.headlineLines[0]}
            <br />
            {t.headlineLines[1]}
          </h1>
          <p className="intro">{t.intro}</p>
        <nav className="dimension-menu" aria-label={t.dimensionMenuLabel}>
          {families.map((family, i) => (
            <div
              className="family"
              key={family}
              role="group"
              aria-label={family}
            >
              <div className="family-title">{family}</div>
              {/* <div className="family-blurb">{familyBlurbs[i]}</div> */}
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
            {dimension.note && <p className="dimension-ends">{dimension.note}</p>}
            <p className="dimension-ends">{t.descriptionSource}</p>
            <p className="dimension-ends">
              {t.lowerPrefix} {dimension.lowLabel} · {t.higherPrefix} {dimension.highLabel}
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
            showHex ? t.scopeHexagons : t.scopeZip
          }
          score={loading || score == null ? null : score}
          note={
            meanSeries
              ? t.nationalMean(meanSeries[meanSeries.length - 1], summary!.years[summary!.years.length - 1], meanSeries[0], summary!.years[0])
              : undefined
          }
        />
        <p className="ai-note">{t.aiNote}</p>
        {!selected && (
          <section className="rail-guide" aria-label={t.guide.title}>
            <h2>{t.guide.title}</h2>
            <ul>
              {t.guide.items.map((item) => (
                <li key={item.bold}>
                  <b>{item.bold}</b>
                  {item.text}
                </li>
              ))}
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
          <section className="selection-card" aria-label={t.selection.ariaLabel}>
            <button
              className="close"
              aria-label={t.selection.close}
              onClick={() => setSelected(null)}
            >
              ×
            </button>
            <div className="eyebrow">{t.selection.eyebrow(year)}</div>
            <h2>{t.selection.title(selected)}</h2>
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
                {loading ? "…" : score == null ? t.selection.noData : score.toFixed(2)}
              </strong>
            </div>
            {!loading && score != null && (
              <>
                <dl className="selected-facts">
                  <dt>{t.selection.differenceFromNeutral}</dt>
                  <dd>
                    {score >= 3 ? "+" : ""}
                    {(score - 3).toFixed(2)}
                  </dd>
                  {percentile != null && (
                    <>
                      <dt>{t.selection.nationalRank}</dt>
                      <dd>{t.selection.percentile(ordinal(Math.round(percentile)))}</dd>
                    </>
                  )}
                  {!absolute && zipStats.sd > 0 && (
                    <>
                      <dt>{t.selection.relativeZ}</dt>
                      <dd>{((score - zipStats.mean) / zipStats.sd).toFixed(2)} σ</dd>
                    </>
                  )}
                  <dt>{t.selection.venues}</dt>
                  <dd>{row!.n_venues.toLocaleString()}</dd>
                  <dt>{t.selection.categories}</dt>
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
                    {t.selection.smallSample}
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
          <b>{t.caption.place}</b>
          <span>
            {showHex ? t.caption.hexagons : t.caption.zip} ·{" "}
            <em>{year}</em> ·{" "}
            {loading
              ? t.caption.loading
              : t.caption.areas(Object.keys(data).length.toLocaleString())}
          </span>
        </div>
        <div className="status" role="status" aria-live="polite">
          {loading && !error && (
            <span>{t.status.loading(assets ? String(year) : t.status.theDatabase)}</span>
          )}
        </div>
        {error && (
          <div className="error-panel" role="alert">
            <strong>{t.error.title}</strong>
            <p>{error}</p>
            <button
              onClick={() => {
                setError("");
                setLoading(true);
                setRetry((n) => n + 1);
              }}
            >
              {t.error.retry}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
