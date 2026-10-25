import React from "react";
import { createRoot } from "react-dom/client";
import { dimensions, families } from "./dimensions";
import "./style.css";
import "./research.css";
import "./themes/fonts";
import Brand from "./Brand";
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
          <div className="eyebrow">
            ABOUT THE RESEARCH · UNITED STATES, 2015–2021
          </div>
          <h1>
            The cultural character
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
            Explore the database <span aria-hidden="true">↗</span>
          </a>
          <div className="research-stats">
            <div>
              <strong>15</strong>
              <span>Cultural dimensions</span>
            </div>
            <div>
              <strong>7</strong>
              <span>Years of observations</span>
            </div>
            <div>
              <strong>50 + D.C.</strong>
              <span>Nationwide coverage</span>
            </div>
            <div>
              <strong>4.96M</strong>
              <span>Source venues</span>
            </div>
          </div>
        </section>
        <section className="research-section" id="dataset">
          <div className="section-number">01 — ABOUT THE DATASET</div>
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
                ZCTA product, with 32,083 distinct areas across the full panel.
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
          <div className="section-number">02 — FROM AMENITIES TO SCENES</div>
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
          <div className="method-steps">
            <div>
              <b>01</b>
              <h3>Map categories</h3>
              <p>
                Connect 4,569 Google Places categories to established cultural
                dimensions.
              </p>
            </div>
            <div>
              <b>02</b>
              <h3>Build venue profiles</h3>
              <p>
                Average category scores within each venue and estimate its
                active years.
              </p>
            </div>
            <div>
              <b>03</b>
              <h3>Aggregate by place</h3>
              <p>
                Average active venues into geographic profiles, retaining venue
                and category counts.
              </p>
            </div>
          </div>
          <h3>Fifteen dimensions, three theoretical families</h3>
          <div className="research-grid dimensions-reference">
            {families.map((family, i) => (
              <article key={family}>
                <h3>{family}</h3>
                <dl>
                  {dimensions
                    .filter((d) => d.family === i)
                    .map((d) => (
                      <React.Fragment key={d.name}>
                        <dt>{d.name}</dt>
                        <dd>{d.description}</dd>
                      </React.Fragment>
                    ))}
                </dl>
              </article>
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
          <div className="section-number">03 — PAPER &amp; RELEASE</div>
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
            <div className="section-number">04 — CONTACT</div>
            <h2>Questions about the research?</h2>
            <p>Contact the corresponding author, Gustavo H. Santos.</p>
            <a
              className="research-button"
              href="mailto:gustavohenriquesantos@alunos.utfpr.edu.br"
            >
              Email the corresponding author <span aria-hidden="true">↗</span>
            </a>
          </div>
          <a className="research-button" href={import.meta.env.BASE_URL}>
            Return to the map <span aria-hidden="true">↗</span>
          </a>
        </section>
      </main>
      <footer className="research-footer">
        <span>Cultural Scenes Database · 2015–2021</span>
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
