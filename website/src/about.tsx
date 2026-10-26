import React from "react";
import { createRoot } from "react-dom/client";
import { dimensions, families } from "./dimensions";
import "./style.css";
import "./research.css";
import "./themes/fonts";
import Brand from "./Brand";
import { classColors } from "./stats";
import { loadSummary, type Summary } from "./data";
import { recolor } from "./theme";
const zoneGroups = [
  { name: "the Northeast", digits: "01" },
  { name: "the Southeast", digits: "23" },
  { name: "the Midwest", digits: "456" },
  { name: "the South Central states", digits: "7" },
  { name: "the West", digits: "89" },
];
/** Highest and lowest regional means for one dimension, grouped by ZIP-code first digit. */
function regionNote(summary: Summary | null, dimension: string) {
  const zones = summary?.zones?.[dimension];
  if (!zones) return null;
  const means = zoneGroups.map((g) => {
    let sum = 0,
      n = 0;
    for (const digit of g.digits) {
      const z = zones[digit];
      if (z) {
        sum += z[0] * z[1];
        n += z[1];
      }
    }
    return { name: g.name, mean: n ? sum / n : NaN };
  });
  const ranked = means.filter((m) => Number.isFinite(m.mean)).sort((x, y) => y.mean - x.mean);
  if (ranked.length < 2) return null;
  const hi = ranked[0],
    lo = ranked[ranked.length - 1];
  return `Highest in ${hi.name} (${hi.mean.toFixed(2)}), lowest in ${lo.name} (${lo.mean.toFixed(2)}); a gap of ${(hi.mean - lo.mean).toFixed(2)} points on a 1–5 scale.`;
}
const Art = ({ name, w, h }: { name: string; w: number; h: number }) => (
  <img
    className="card-art"
    src={`${import.meta.env.BASE_URL}art/${name}.png`}
    alt=""
    width={w}
    height={h}
    onError={(e) => (e.currentTarget.style.display = "none")}
  />
);
function Research() {
  const [summary, setSummary] = React.useState<Summary | null>(null);
  React.useEffect(() => {
    loadSummary()
      .then(setSummary)
      .catch(() => {});
  }, []);
  return (
    <div className="research-page" id="top">
      <header className="research-header">
        <Brand />
        <nav aria-label="Research sections">
          <a href="#overview">Overview</a>
          <a href="#dataset">Dataset</a>
          <a href="#methodology">Methodology</a>
          <a href="#citation">Citation</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="research-button" href={import.meta.env.BASE_URL}>
          Explore the map <span aria-hidden="true">↗</span>
        </a>
      </header>
      <main className="research-main">
        <section className="research-hero" id="overview">
          <img
            className="research-logo"
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="U.S. Cultural Scenes logo"
          />
          <img
            className="hero-desk"
            src={`${import.meta.env.BASE_URL}art/hero-desk.png`}
            alt=""
            width={720}
            height={520}
          />
          <div className="eyebrow">
            ABOUT THE RESEARCH · UNITED STATES, 2015–2021
          </div>
          <h1>
            <em className="brand-us">U.S.</em> Cultural Scenes Database
          </h1>
          <p className="research-lead">
            The cultural character of everyday places: a nationwide database of
            the signals expressed by restaurants, shops, cultural venues,
            services, and other local amenities.
          </p>
          <a
            className="research-button primary"
            href={import.meta.env.BASE_URL}
          >
            Explore the map <span aria-hidden="true">↗</span>
          </a>
        </section>
          <figure className="fig-wide">
            <img
              className="fig-map"
              src={`${import.meta.env.BASE_URL}figures/hero.jpg`}
              alt="Map of Neighborliness scores across U.S. ZIP code areas, 2021"
              width={1100}
              height={595}
            />
            <figcaption>
              Fig. 1 · Neighborliness across U.S. ZIP code areas, 2021, in
              seven quantile classes
            </figcaption>
          </figure>
        <section className="research-section" id="dataset">
          <div className="section-number">About the dataset</div>
          <h2>A different lens on neighborhoods.</h2>
          <p>
            Demographic and economic statistics describe important aspects of a
            place. This database adds another perspective: the cultural meanings
            communicated by the amenities around us. Different combinations of
            venues can express qualities such as Neighborliness, Glamour,
            Tradition, or Self-Expression.
          </p>
          <p>
            Grounded in Scenes Theory, the database represents each area through
            fifteen dimensions rather than assigning it a single cultural type.
            It covers all fifty U.S. states and the District of Columbia, with
            annual observations from 2015 through 2021.
          </p>
          <div className="research-grid">
            <article>
              <Art name="card-geographic" w={480} h={300} />
              <span className="section-number">NATIONWIDE</span>
              <h3>Five geographic products</h3>
              <p>
                H3 hexagons at resolutions 6, 7, and 8; Census ZIP Code
                Tabulation Areas; and Census tracts. This explorer displays the
                ZCTA product, with 32,083 distinct areas across all years (31,034 in 2021).
              </p>
            </article>
            <article>
              <Art name="card-observations" w={480} h={300} />
              <span className="section-number">LONGITUDINAL</span>
              <h3>Place × year observations</h3>
              <p>
                Each record contains fifteen scene scores, the number of active
                venues, and the number of represented amenity categories. The
                ZCTA panel contains 213,871 area-year records.
              </p>
            </article>
            <article>
              <Art name="card-methods" w={480} h={300} />
              <span className="section-number">REUSABLE</span>
              <h3>Data and methods</h3>
              <p>
                The research release includes aggregated geographic indicators
                and the category-to-scene mapping. Source establishments, review
                text, and user identifiers are not redistributed.
              </p>
            </article>
          </div>
        </section>
        <section className="research-section" id="methodology">
          <div className="section-number">From amenities to scenes</div>
          <h2>How the database is built.</h2>
          <p>
            The pipeline transfers established Yelp-based Scenes scores to
            Google Places categories using semantic mapping. It derives
            fifteen-dimensional profiles for venues by averaging their category
            scores, then averages the profiles of active venues within each
            geographic area and year.
          </p>
          <p>
            Approximately 658.6 million reviews are used to estimate venue
            activity: a venue is treated as active between its first and last
            observed review years, inclusive. Geographic indicators are based on
            venues, rather than weighted by the number of reviews.
          </p>
          <ol className="pipeline" aria-label="Data pipeline">
            <li>
              <Art name="pipe-yelp" w={360} h={240} />
              <b className="word">Yelp</b>
              <h3>Established scene scores</h3>
              <p>Yelp-based Scenes scores are the starting point.</p>
            </li>
            <li>
              <Art name="pipe-categories" w={360} h={240} />
              <b>4,569</b>
              <h3>Google Places categories</h3>
              <p>Mapped to the cultural dimensions by semantic similarity.</p>
            </li>
            <li>
              <Art name="pipe-venues" w={360} h={240} />
              <b>4.96M</b>
              <h3>Venue profiles</h3>
              <p>
                Category scores averaged per venue; active between first and
                last review year (658.6M reviews).
              </p>
            </li>
            <li>
              <Art name="pipe-zip" w={360} h={240} />
              <b>32,083</b>
              <h3>ZIP areas</h3>
              <p>
                Active venues averaged by area and year, with venue and
                category counts retained.
              </p>
            </li>
          </ol>
          <h3>Fifteen dimensions, three theoretical families</h3>
          <div
            className="shared-ramp"
            role="img"
            aria-label="Shared color key: seven classes from teal for lower expression to vermilion for higher expression"
          >
            <span>Lower expression</span>
            {classColors(recolor(dimensions[0])).map((c) => (
              <i key={c} style={{ background: c }} />
            ))}
            <span>Higher expression</span>
            <em>
              Each map is cut into seven equally populated classes, so color
              compares areas within one dimension.
            </em>
          </div>
          <div className="dimensions-reference">
            {families.map((family, i) => (
              <section key={family}>
                <img
                  className="family-spot"
                  src={`${import.meta.env.BASE_URL}art/family-${family.toLowerCase()}.png`}
                  alt=""
                  width={360}
                  height={240}
                />
                <h3>{family}</h3>
                <div className="dimension-figures">
                  {dimensions
                    .filter((d) => d.family === i)
                    .map((d) => (
                      <figure key={d.name}>
                        <a
                          href={`${import.meta.env.BASE_URL}?dimension=${encodeURIComponent(d.name)}`}
                          aria-label={`Open ${d.name} on the map`}
                        >
                        <img
                          src={`${import.meta.env.BASE_URL}figures/${d.name.toLowerCase()}.jpg`}
                          alt={`Map of ${d.name} scores across U.S. ZIP code areas, 2021`}
                          width={564}
                          height={305}
                        />
                        </a>
                        <figcaption>
                          <b>{d.name}</b>
                          <span>{d.description}</span>
                          {regionNote(summary, d.name) && (
                            <em className="zone-note">
                              {regionNote(summary, d.name)}
                            </em>
                          )}
                        </figcaption>
                      </figure>
                    ))}
                </div>
              </section>
            ))}
          </div>
          <div className="reading-note">
            <h3>Reading the map</h3>
            <p>
              Scores use the original 1–5 framework, with 3 as the neutral
              midpoint. The map opens on a fixed scale (Absolute): seven
              equal-width classes between 2 and 4, so pale means close to
              neutral and the true size of differences is visible. A Relative
              view splits all areas for the chosen dimension and year into
              seven equally populated classes and colors them against each
              other: the pale middle class holds the median
              area, teal classes fall below it and vermilion classes above it.
              The legend gives the class boundaries, the selection panel
              states each area&rsquo;s distance from the theoretical neutral of
              3, and scores keep their original numerical values. Gray areas have no
              data for the selected year, and hatched areas rest on fewer than
              ten venues.
            </p>
            <p>
              These indicators describe the observed amenity environment. They
              are not surveys of residents’ beliefs or identities. Small venue
              counts deserve additional care; the explorer flags fewer than ten
              venues without treating that value as a validated reliability
              threshold. ZCTAs are Census statistical areas, not USPS delivery
              zones; this explorer uses the pipeline’s 2025 TIGER/Line ZCTA520
              boundaries.
            </p>
          </div>
        </section>
        <section className="research-section" id="citation">
          <div className="section-number">Paper &amp; release</div>
          <h2>The research behind the database.</h2>
          <div className="citation-card">
            <span className="eyebrow">MANUSCRIPT</span>
            <h3>
              Spatiotemporal cultural scene indicators for the United States
              from Google Places data
            </h3>
            <p>
              Gustavo H. Santos, Fernanda R. Gubert, Daniel Silver, Terry N.
              Clark, and Thiago H. Silva.
            </p>
            <p>
              The versioned research downloads and dataset DOI are being
              prepared for a Zenodo release. Publication and citation links will
              be added when available.
            </p>
            <a
              className="research-button"
              href="https://github.com/MInDS-lab-UTFPR/US_cultural_Scenes_atlas"
              target="_blank"
              rel="noopener noreferrer"
            >
              Source code on GitHub <span aria-hidden="true">↗</span>
            </a>
          </div>
          <p className="theory-credit">
            Theoretical foundation: Silver &amp; Clark (2016),{" "}
            <em>Scenescapes: How Qualities of Place Shape Social Life.</em>
          </p>
        </section>
        <section className="research-section research-contact" id="contact">
          <img
            className="postmark"
            src={`${import.meta.env.BASE_URL}art/postmark.png`}
            alt=""
            width={300}
            height={300}
          />
          <div>
            <div className="section-number">Contact</div>
            <h2>Contact</h2>
            <p>Contact the corresponding author, Gustavo H. Santos.</p>
            <a
              className="research-button"
              href="mailto:gustavohenriquesantos@alunos.utfpr.edu.br"
            >
              Email the corresponding author <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      </main>
      <footer className="research-footer">
        <span>
          Cultural Scenes Database · 2015–2021 · Boundaries: U.S. Census
          TIGER/Line ZCTA520
        </span>
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Research />
  </React.StrictMode>,
);
