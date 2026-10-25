import React from "react";
import { createRoot } from "react-dom/client";
import { dimensions, families } from "./dimensions";
import "./style.css";
import "./research.css";
import "./themes/fonts";
import Brand from "./Brand";
import { classColors } from "./stats";
import { recolor } from "./theme";
function Research() {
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
          <figure className="hero-figure">
            <img
              className="hero-map"
              src={`${import.meta.env.BASE_URL}figures/hero.jpg`}
              alt="Map of Neighborliness scores across U.S. ZIP code areas, 2021"
              width={1100}
              height={595}
            />
            <figcaption>
              Neighborliness across U.S. ZIP code areas, 2021 · seven quantile
              classes
            </figcaption>
          </figure>
          <div className="eyebrow">
            ABOUT THE RESEARCH · UNITED STATES, 2015–2021
          </div>
          <h1>
            The cultural character{" "}
            <br />
            of everyday places.
          </h1>
          <p className="research-lead">
            A nationwide database of the cultural signals expressed by
            restaurants, shops, cultural venues, services, and other local
            amenities.
          </p>
          <a
            className="research-button primary"
            href={import.meta.env.BASE_URL}
          >
            Explore the map <span aria-hidden="true">↗</span>
          </a>
          <dl className="research-figures">
            <div>
              <dt>Cultural dimensions</dt>
              <dd>15</dd>
            </div>
            <div>
              <dt>Years, 2015–2021</dt>
              <dd>7</dd>
            </div>
            <div>
              <dt>ZIP areas</dt>
              <dd>32,083</dd>
            </div>
            <div>
              <dt>Source venues</dt>
              <dd>4.96M</dd>
            </div>
          </dl>
        </section>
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
              <span className="section-number">NATIONWIDE</span>
              <h3>Five geographic products</h3>
              <p>
                H3 hexagons at resolutions 6, 7, and 8; Census ZIP Code
                Tabulation Areas; and Census tracts. This explorer displays the
                ZCTA product, with 32,083 distinct areas across all years (31,034 in 2021).
              </p>
            </article>
            <article>
              <span className="section-number">LONGITUDINAL</span>
              <h3>Place × year observations</h3>
              <p>
                Each record contains fifteen scene scores, the number of active
                venues, and the number of represented amenity categories. The
                ZCTA panel contains 213,871 area-year records.
              </p>
            </article>
            <article>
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
              <b>Yelp</b>
              <h3>Established scene scores</h3>
              <p>Yelp-based Scenes scores are the starting point.</p>
            </li>
            <li>
              <b>4,569</b>
              <h3>Google Places categories</h3>
              <p>Mapped to the cultural dimensions by semantic similarity.</p>
            </li>
            <li>
              <b>4.96M</b>
              <h3>Venue profiles</h3>
              <p>
                Category scores averaged per venue; active between first and
                last review year (658.6M reviews).
              </p>
            </li>
            <li>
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
              midpoint. The map emphasizes deviations through a fixed 2–4 color
              range; scores outside that range retain their original numerical
              values. Gray areas have no data for the selected year.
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
          <div>
            <div className="section-number">Contact</div>
            <h2>Questions about the research?</h2>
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
          TIGER/Line ZCTA520 · Set in Anton and Source Serif 4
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
