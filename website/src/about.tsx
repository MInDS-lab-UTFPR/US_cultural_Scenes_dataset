import React from "react";
import { createRoot } from "react-dom/client";
import { dimensions, families, familyBlurbs } from "./dimensions";
import { about as t, site } from "./copy";
import "./style.css";
import "./research.css";
import "./themes/fonts";
import Brand from "./Brand";
import { classColors } from "./stats";
import { loadSummary, type Summary } from "./data";
import { recolor } from "./theme";
const zoneGroups = [
  { name: t.dimensions.regions[0], digits: "01" },
  { name: t.dimensions.regions[1], digits: "23" },
  { name: t.dimensions.regions[2], digits: "456" },
  { name: t.dimensions.regions[3], digits: "7" },
  { name: t.dimensions.regions[4], digits: "89" },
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
  return t.dimensions.regionNote(hi.name, hi.mean.toFixed(2), lo.name, lo.mean.toFixed(2), (hi.mean - lo.mean).toFixed(2));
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
        <nav aria-label={t.nav.label}>
          {t.nav.items.map((item) => (
            <a key={item.href} href={item.href}>
              {item.text}
            </a>
          ))}
        </nav>
        <a className="research-button" href={import.meta.env.BASE_URL}>
          {t.exploreMap} <span className="arrow" aria-hidden="true">→</span>
        </a>
      </header>
      <main className="research-main">
        <section className="research-hero" id="overview">
          <img
            className="research-logo"
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt={site.logoAlt}
          />
          <img
            className="hero-desk"
            src={`${import.meta.env.BASE_URL}art/hero-desk.png`}
            alt=""
            width={720}
            height={520}
          />
          <div className="eyebrow">{t.hero.eyebrow}</div>
          <h1>
            <em className="brand-us">{site.nameUs}</em> {site.nameRest}
          </h1>
          <p className="research-lead">{t.hero.lead}</p>
          <a
            className="research-button primary"
            href={import.meta.env.BASE_URL}
          >
            {t.exploreMap} <span className="arrow" aria-hidden="true">→</span>
          </a>
        </section>
        <section className="research-section" id="dataset">
          <div className="section-number">{t.dataset.kicker}</div>
          <h2>{t.dataset.title}</h2>
          {t.dataset.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <div className="research-grid">
            {t.dataset.cards.map((card) => (
              <article key={card.title}>
                <Art name={card.art} w={480} h={300} />
                <span className="section-number">{card.kicker}</span>
                <h3>{card.title}</h3>
                <p>{card.text}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="research-section" id="methodology">
          <div className="section-number">{t.methodology.kicker}</div>
          <h2>{t.methodology.title}</h2>
          {t.methodology.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <ol className="pipeline" aria-label={t.methodology.pipelineLabel}>
            {t.methodology.pipeline.map((step) => (
              <li key={step.title}>
                <Art name={step.art} w={360} h={240} />
                <b className={"word" in step ? "word" : undefined}>{step.figure}</b>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
          <h3>{t.dimensions.title}</h3>
          <div className="shared-ramp" role="img" aria-label={t.dimensions.rampLabel}>
            <span>{t.dimensions.rampLow}</span>
            {classColors(recolor(dimensions[0])).map((c) => (
              <i key={c} style={{ background: c }} />
            ))}
            <span>{t.dimensions.rampHigh}</span>
            <em>{t.dimensions.rampNote}</em>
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
                          aria-label={t.dimensions.openOnMap(d.name)}
                        >
                          <img
                            src={`${import.meta.env.BASE_URL}figures/${d.name.toLowerCase()}.jpg`}
                            alt={t.dimensions.mapAlt(d.name)}
                            width={564}
                            height={305}
                          />
                        </a>
                        <figcaption>
                          <b>{d.name}</b>
                          <span>{d.description}</span>
                          {d.note && <em className="zone-note">{d.note}</em>}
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
          <p className="footnote">{t.dimensions.source}</p>
          <div className="reading-note">
            <h3>{t.reading.title}</h3>
            {t.reading.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </section>
        <section className="research-section" id="citation">
          <div className="section-number">{t.citation.kicker}</div>
          <h2>{t.citation.title}</h2>
          <div className="citation-card">
            <span className="eyebrow">{t.citation.cardEyebrow}</span>
            <h3>{t.citation.paperTitle}</h3>
            <p>{t.citation.authors}</p>
            <p>{t.citation.release}</p>
            <a
              className="research-button"
              href={site.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t.citation.codeButton} <span aria-hidden="true">↗</span>
            </a>
            <a
              className="research-button"
              href={site.dataUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t.citation.dataButton} <span aria-hidden="true">↗</span>
            </a>
          </div>
          <p className="theory-credit">
            {t.citation.theoryCredit}
            <em>{t.citation.theoryBook}</em>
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
            <div className="section-number">{t.contact.kicker}</div>
            <h2>{t.contact.title}</h2>
            <p>{t.contact.text}</p>
            <a className="research-button" href={`mailto:${site.contactEmail}`}>
              {t.contact.button} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </section>
      </main>
      <footer className="research-footer">
        <div className="footer-text">
          {t.footer.split("\n").map((line) => (
            <span key={line}>{line.trim()}</span>
          ))}
        </div>
        <a href="#top">{t.backToTop}</a>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Research />
  </React.StrictMode>,
);
