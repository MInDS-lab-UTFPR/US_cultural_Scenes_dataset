import React from "react";
import { createRoot } from "react-dom/client";
import { dimensions, families, familyBlurbs } from "./dimensions";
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
            A national map of what local venues, from tattoo studios to
            churches, say about the cultural character of a place, scored on
            the 15 dimensions of Scenes Theory, 2015–2021.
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
              alt="Map of Neighborliness scores on hexagons covering the United States, 2021"
              width={1100}
              height={595}
            />
            <figcaption>
              Fig. 1 · Neighborliness, 2021, on the atlas’s overview grid
              (H3 resolution-4 hexagons, about 1,800 km²)
            </figcaption>
          </figure>
        <section className="research-section" id="dataset">
          <div className="section-number">About the dataset</div>
          <h2>What venues say about a place</h2>
          <p>
            Scenes Theory holds that culture is a system of symbols and meanings
            expressed in everyday activities and organizations. A cluster of
            tattoo parlors and piercing studios suggests a more transgressive
            place; a cluster of elementary schools, community centers and
            playgrounds suggests a more neighborly and local one. Demographic
            and economic statistics describe other important aspects of a
            place; this database adds the cultural meanings that its venues
            express.
          </p>
          <p>
            The theory describes a place on fifteen dimensions, in three
            families: theatricality, authenticity and legitimacy. Each area gets
            a score on every dimension rather than a single cultural type. The
            scores describe the venues of an area, not the people who live
            there. The database covers the fifty U.S. states and the District
            of Columbia, with annual scores from 2015 through 2021, drawn from
            about 5 million venues listed on Google Maps.
          </p>
          <div className="research-grid">
            <article>
              <Art name="card-geographic" w={480} h={300} />
              <span className="section-number">NATIONWIDE</span>
              <h3>Five ways to cut the map</h3>
              <p>
                H3 hexagons (a grid that does not depend on administrative
                boundaries) at three sizes; Census ZIP Code Tabulation Areas;
                and Census tracts. This explorer displays the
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
                The release includes scores for each area and year and the
                table that gives every Google Places category its 15 scores. Source establishments, review
                text, and user identifiers are not redistributed.
              </p>
            </article>
          </div>
        </section>
        <section className="research-section" id="methodology">
          <div className="section-number">From amenities to scenes</div>
          <h2>How the scores are made</h2>
          <p>
            Earlier Scenes work coded venue categories by hand and carried those
            codes to Yelp’s categories. Google Places names its categories
            differently, so each Google category takes the 15 scores of the Yelp
            category whose description is closest in meaning. A venue’s profile
            is the average over its categories, and an area’s score in a year is
            the average over its active venues.
          </p>
          <p>
            Review dates are the only evidence of when a venue operated, so a
            venue counts as active from the year of its first review to the year
            of its last (about 658.6 million reviews, through September 2021).
            Scores average venues, not reviews.
          </p>
          <ol className="pipeline" aria-label="Data pipeline">
            <li>
              <Art name="pipe-yelp" w={360} h={240} />
              <b className="word">Yelp</b>
              <h3>Hand-coded Yelp categories</h3>
              <p>Yelp categories carry scores on the 15 dimensions.</p>
            </li>
            <li>
              <Art name="pipe-categories" w={360} h={240} />
              <b>4,569</b>
              <h3>Google Places categories</h3>
              <p>Each takes the scores of the Yelp category closest in meaning.</p>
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
            <span>Lower</span>
            {classColors(recolor(dimensions[0])).map((c) => (
              <i key={c} style={{ background: c }} />
            ))}
            <span>Higher</span>
            <em>
              Color shows how far an area is from the neutral score of 3
              (Absolute) or from the other areas (Relative).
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
                <p className="family-blurb">{familyBlurbs[i]}</p>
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
              Scores run from 1 to 5, with 3 as the neutral midpoint, and most
              areas lie close to 3. The map opens on a fixed scale (Absolute):
              seven equal-width classes between 2 and 4, so pale means close to
              neutral. Because most areas are close to 3, many are pale; the
              Relative view instead compares areas with each other, with seven
              bands at 0.5, 1 and 2 standard deviations around the average of
              the areas shown (teal below, vermilion above).
              The legend gives the class boundaries, the selection panel
              states each area&rsquo;s distance from 3, and scores keep their
              original numerical values. Gray areas have no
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
          TIGER/Line ZCTA520 · Venue data: Google Places, via the UCSD McAuley
          Lab Google Local Reviews (2021) · Data: CC BY 4.0 · Funding: CNPq ·
          Interface, artwork and parts of the code were produced with AI tools
          (Codex, Claude) under the authors’ direction; the README describes
          how.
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
