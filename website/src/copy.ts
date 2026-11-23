/**
 * All user-facing text of the atlas, in one place for copyediting.
 *
 * Edit the wording here; the components (App.tsx, about.tsx, Legend.tsx, ...)
 * only read from this file. Notes:
 *  - Each paragraph is one string. Line breaks in the source do not matter.
 *  - Strings that are functions fill in numbers computed from the data.
 *  - Page titles and meta descriptions live in index.html and about.html.
 *  - The citation block and the numbers quoted in the About text (areas, venues,
 *    reviews) are facts about the release: check them against the README.
 */

export const site = {
  /** Shown in the wordmark; `us` is set in italics. */
  nameUs: "U.S.",
  nameRest: "Cultural Scenes Dataset",
  homeLabel: "Cultural Scenes Dataset home",
  logoAlt: "U.S. Cultural Scenes logo",
  repoUrl: "https://github.com/MInDS-lab-UTFPR/US_cultural_Scenes_dataset",
  dataDoi: "10.5281/zenodo.23645534",
  dataUrl: "https://doi.org/10.5281/zenodo.23645534",
  contactEmail: "gustavohenriquesantos@alunos.utfpr.edu.br",
};

/** The three families of Scenes Theory, and what each is about. */
export const families = ["Theatricality", "Authenticity", "Legitimacy"] as const;
export const familyBlurbs = [
  "Styles of public performance and self-presentation.",
  "What makes a place or an identity feel genuine or fake.",
  "The principles by which ways of life are judged right or wrong.",
] as const;

/**
 * The 15 dimensions. `description` is quoted from Silver & Clark (2016),
 * Scenescapes, chapter 2 ("Dimensions of Scenes"), where each dimension has a
 * short capsule description; `note` is our own clarification of how to read the
 * score in this dataset. `low` and `high` say what a lower or higher score means
 * (from Table 1 of the manuscript).
 */
export const dimensionText: Record<
  string,
  { description: string; low: string; high: string; note?: string }
> = {
  Glamour: {
    description:
      "Glamorous scenes place one in the presence of dazzling, shimmering, mysterious but seductive personae, perfectly fashioned, like me but more than me.",
    low: "More ordinary",
    high: "More glamorous",
  },
  Neighborliness: {
    description:
      "Neighborly scenes highlight closeness, personal networks, and the intimacy of face-to-face relations.",
    low: "More socially distant",
    high: "More neighborly",
  },
  Transgression: {
    description:
      "Transgression breaks conventional styles of appearance, shattering normal expectations for proper comportment, dress, and manners, outraging mainstream sensibilities.",
    low: "More conventional",
    high: "More transgressive",
  },
  Formality: {
    description:
      "Formal scenes prize highly ritualized, often ceremonial standards of dress, speech, and appearance. These set one apart from humdrum routine by designating spaces where strict canons of “good form” reign.",
    low: "More informal",
    high: "More formal",
  },
  Exhibitionism: {
    description:
      "Exhibitionism makes private aspects of the self highly visible publicly. The self becomes an object to be looked at, an exhibit to be admired.",
    low: "More reserved",
    high: "More exhibitionistic",
  },
  Locality: {
    description:
      "Locality highlights being from here, being rooted in this place and this place only, untainted by alien customs.",
    low: "More global or non-local",
    high: "More locally rooted",
  },
  Ethnicity: {
    description:
      "As a type of authenticity, ethnic customs suggest deep, unchosen, originary practices, somehow resistant to and undiluted by a homogenizing, deracinated, abstract global monoculture.",
    low: "Less ethnically marked",
    high: "More ethnically marked",
    note: "The score describes the amenities of an area, not the ethnicity of its residents.",
  },
  State: {
    description:
      "Modern states transform populations without deep national identifications into peoples with national identities, national histories, national parks, national curricula, national flowers, national birds, and national songs.",
    low: "Less state-oriented",
    high: "More state-oriented",
    note: "This is the nation-state, not a geographic state code.",
  },
  Corporateness: {
    description:
      "Transnational, global, cutting across states, regions, and ethnicities, the symbols of the modern megacorporation assert the right to define what is genuine and what is not, claiming the allegiance of many.",
    low: "More independent",
    high: "More corporate",
  },
  Rationality: {
    description:
      "The true self lies in the mind—this is the ideal of rational authenticity. The spontaneous exercise of reason is deeper than the arbitrary and external circumstances of location, ethnicity, or nationality.",
    low: "Less rationalized",
    high: "More rationalized",
  },
  Tradition: {
    description:
      "Tradition connects us to a past the weight of which informs our reasons for acting in the here and now. The present moment is felt as organically connected to a historical narrative whereby the wisdom of the ages continues to speak.",
    low: "More novel",
    high: "More traditional",
  },
  "Self-Expression": {
    description:
      "Self-expression bases legitimacy in the actualization of an individual personality. The good person is one who brings her own unique take, her own personal style, her own way of seeing, to each and every one of her actions.",
    low: "More prescribed",
    high: "More self-expressive",
  },
  Charisma: {
    description:
      "Charisma creates legitimacy through the extraordinary qualities and accomplishments of great figures. Charisma connects us to magnetically compelling heroes, enjoining us to follow them, regardless of established rules and historic conventions.",
    low: "More routine",
    high: "More charismatic",
  },
  Egalitarian: {
    description:
      "That legitimacy depends on respecting human equality stands at the core of egalitarianism. All people, close or far, high or low, deserve fair and equal treatment.",
    low: "Less egalitarian",
    high: "More egalitarian",
  },
  Utilitarian: {
    description:
      "Instrumentalizing the current situation is the centerpiece of a utilitarian basis of authority. Utilitarian legitimacy hews not to tradition or prophets but to Profit.",
    low: "Less utilitarian",
    high: "More utilitarian",
  },
};

/** The map page (App.tsx). */
export const app = {
  mastheadTag: "Scenes Theory scores for U.S. places, 2015–2021",
  aboutLink: "Click here to know more",
  aboutLinkSr: " (opens in a new tab)",
  eyebrow: "What venues say about places",
  headlineLines: ["The cultural", "character of place."],
  intro:
    "A cluster of tattoo studios suggests a more transgressive place; a cluster of schools and playgrounds, a more neighborly one. This map scores the venues of about 31,000 U.S. ZIP code areas on the 15 dimensions of Scenes Theory. Scores describe venues, not residents.",
  dimensionMenuLabel: "Cultural dimension",
  descriptionSource: "Description: Silver & Clark (2016), Scenescapes, ch. 2.",
  lowerPrefix: "Lower:",
  higherPrefix: "Higher:",
  aiNote:
    "Interface, artwork and parts of the code were produced with AI tools under the authors’ direction; Venue data via the UCSD McAuley Lab Google Local Reviews (2021).",
  scopeHexagons: "Hexagons of about 1,800 km²; zoom in for ZIP areas",
  scopeZip: "ZIP code areas",
  /** Note under the legend: the national mean of the chosen dimension. */
  nationalMean: (last: number, lastYear: number, first: number, firstYear: number) =>
    `National mean ${last.toFixed(2)} in ${lastYear}, ${first.toFixed(2)} in ${firstYear}.`,
  guide: {
    title: "What you can do",
    items: [
      { bold: "Pick a dimension", text: " above to recolor the map." },
      { bold: "Click any area", text: " for its score, national rank and trend since 2015." },
      { bold: "Scroll or zoom", text: " to move from regional hexagons to ZIP code areas." },
      { bold: "Scrub or play the years", text: " along the ruler below the map." },
      {
        bold: "Switch Absolute / Relative",
        text: " to compare against the neutral score of 3 or against the other areas with the Z-Score.",
      },
      {
        bold: "Read changes over time with care.",
        text: " A venue counts as active from its first to its last review year.",
      },
    ],
  },
  selection: {
    ariaLabel: "Selected area",
    close: "Close selected area",
    eyebrow: (year: number) => `SELECTED AREA · ${year}`,
    title: (zip: string) => `ZIP ${zip}`,
    noData: "No data",
    differenceFromNeutral: "Difference from neutral",
    nationalRank: "National rank",
    percentile: (ordinal: string) => `${ordinal} percentile`,
    relativeZ: "Relative z-score",
    venues: "Venues",
    categories: "Amenity categories",
    smallSample:
      "Small sample: fewer than 10 venues.",
  },
  caption: {
    place: "United States",
    hexagons: "HEXAGON OVERVIEW",
    zip: "ZIP CODE AREAS",
    loading: "LOADING…",
    areas: (n: string) => `${n} ZIP AREAS`,
  },
  status: {
    loading: (what: string) => `Loading ${what}…`,
    theDatabase: "the dataset",
  },
  error: {
    title: "Unable to load the dataset",
    retry: "Retry",
  },
};

/** The legend above the key (Legend.tsx). */
export const legend = {
  ariaLabel: "Score color legend",
  heading: "SCENE SCORE",
  headingAbsolute: "FIXED 2–4 SCALE",
  headingRelative: "COMPARED WITH OTHER AREAS",
  modeLabel: "Color scale",
  relative: "Relative",
  absolute: "Absolute",
  histogramLabel: (name: string, min: string, max: string) =>
    `Distribution of ${name} scores across U.S. areas, from ${min} to ${max}`,
  lowerDefault: "Lower",
  higherDefault: "Higher",
  lowerRelative: "Lower than other areas",
  higherRelative: "Higher than other areas",
  neutral: "Neutral 3",
  mean: (m: string) => `Mean ${m}`,
  noteAbsolute:
    "Scores run from 1 to 5 and most areas lie close to the neutral 3. Seven equal-width classes from 2 to 4: pale means near neutral.",
  noteRelative: (sd: string, mean: string) =>
    `Compared with the other areas shown: bands mark 0.5, 1 and 2 standard deviations (SD ${sd}) from their average (${mean}).`,
  noData: "No data",
  fewVenues: "Fewer than 10 venues",
};

/** Year ruler (YearTimeline.tsx) and trend line (Sparkline.tsx). */
export const timeline = {
  ariaLabel: "Reference year",
  yearLabel: "YEAR",
  pause: "Pause year playback",
  play: "Play years in sequence",
  previous: "Previous year",
  next: "Next year",
  rulerLabel: "Year timeline",
  hint: "Drag or scroll",
};
export const sparkline = {
  area: "area",
  nationalMean: "national mean",
  noData: "no data",
  ariaLabel: (series: string) => `Score by year: ${series}`,
};

/** Hover tooltip on the map (MapView.tsx). */
export const tooltip = {
  title: (zip: string, year: number) => `ZIP code area ${zip} · ${year}`,
  noData: "No data",
  meta: (diff: string, venues: string, small: boolean) =>
    `${diff} from neutral · ${venues} venues${small ? " · Small sample" : ""}`,
  mapLabel: (region: string) => `${region} cultural scenes map`,
  contiguous: "Contiguous United States",
  alaska: "Alaska",
  hawaii: "Hawaii",
  resetView: "Reset national view",
  basemapUnavailable: "Basemap unavailable. Scene data is still available.",
  webglRequired: "Map rendering requires WebGL. Enable hardware acceleration or try another browser.",
  attribution: "U.S. Census Bureau · Natural Earth",
};

/** The About page (about.tsx). */
export const about = {
  nav: {
    label: "Research sections",
    items: [
      { href: "#overview", text: "Overview" },
      { href: "#dataset", text: "Dataset" },
      { href: "#methodology", text: "Methodology" },
      { href: "#citation", text: "Citation" },
      { href: "#contact", text: "Contact" },
    ],
  },
  exploreMap: "Explore the map",
  hero: {
    eyebrow: "ABOUT THE RESEARCH · UNITED STATES, 2015–2021",
    lead:
      "A national map of the cultural character of neighborhoods, based on local venues, scored on the 15 dimensions of Scenes Theory. 2015-2021."
      // "A national map of what local venues, from tattoo studios to churches, say about the cultural character of a place, scored on the 15 dimensions of Scenes Theory, 2015–2021.",
  },
  dataset: {
    kicker: "About the dataset",
    title: "What venues say about a place",
    paragraphs: [
      "What tattoo parlors and piercing studios say about the neighborhood you live? What about elementary schools, community centers and playgrounds? Different venues can be combined in different ways to produce unique cultural profiles. Scenes Theory is a sociologic-grounded approach to help us understand these different profiles, what describes then, how they relate and evolve.",
      "The theory describes different POI categories using 15 dimensions. For example, piercing studio are more transgressive (i.e. breaks conventional styles), while community centers are more neighborly. These dimesions, scored, from 1 to 5, for each POI category by a team of experts, is averaged using all the POIs in a certain place, building up the cultural profile. To better organize the 15 dimensions, explained in more detail below, they are grouped in 3 families: theatricality, authenticity and legitimacy.",
      // "Scenes Theory holds that culture is a system of symbols and meanings expressed in everyday activities and organizations. A cluster of tattoo parlors and piercing studios suggests a more transgressive place; a cluster of elementary schools, community centers and playgrounds suggests a more neighborly and local one. Demographic and economic statistics describe other important aspects of a place; this database adds the cultural meanings that its venues express.",
      // "The theory describes a place on fifteen dimensions, in three families: theatricality, authenticity and legitimacy. Each area gets a score on every dimension rather than a single cultural type. The scores describe the venues of an area, not the people who live there. The database covers the fifty U.S. states and the District of Columbia, with annual scores from 2015 through 2021, drawn from about 5 million venues listed on Google Maps.",
    ],
    cards: [
      {
        art: "card-geographic",
        kicker: "NATIONWIDE",
        title: "Where does a neighborhood begin and end?",
        text: "Where we draw neighborhood boundaries can shape how we understand local culture. To account for this, we provide the U.S. Cultural Scenes Dataset in five spatial representations: Census Tracts, ZIP Code areas, and three resolutions of the H3 hierarchical hexagonal grid (average cell areas of 36.13 km², 5.16 km², and 0.737 km²). Our paper explores how different spatial units influence the analysis of cultural scenes." 
        // "H3 hexagons (a grid that does not depend on administrative boundaries) at three sizes; Census ZIP Code Tabulation Areas; and Census tracts. This explorer displays the ZCTA product, with 32,083 distinct areas across all years (31,034 in 2021).",
      },
      {
        art: "card-observations",
        kicker: "LONGITUDINAL",
        title: "How culture evolves?",
        text: "The U.S. Cultural Scenes dataset provides yearly cultural snapshots of the U.S. We use more than 600 million Google Places reviews to estimate when each venue was active to track the cultural evolution." 
        // Each record contains fifteen scene scores, the number of active venues, and the number of represented amenity categories. The ZCTA panel contains 213,871 area-year records.",
      },
      {
        art: "card-methods",
        kicker: "REUSABLE",
        title: "Data and methods",
        text: "The U.S. Cultural Scenes dataset releases the Scenes scores for each area and year; It also provides a table to map every Google Places category to its 15 scenes scores, and the code to apply it to different POI sources.", 
        // "The release includes scores for each area and year and the table that gives every Google Places category its 15 scores. Source establishments, review text, and user identifiers are not redistributed.",
      },
    ],
  },
  methodology: {
    kicker: "From venues to scenes",
    title: "How the scores are made",
    paragraphs: [
      "A team of experts originally assigned scores to NAICS and Yellow Pages venue categories across the 15 Scenes dimensions. These scores were then transferred to Yelp categories through semantic matching. Using a similar approach, we mapped Google Places categories to their closest Yelp equivalents. Each venue's cultural profile is the average of its category scores, while an area's annual score is the average across its active venues.",
      "To identify active venues, we use 658.6 million reviews. A venue is considered active from the year of its first review through the year of its last review."
      // "Earlier Scenes work coded venue categories by hand and carried those codes to Yelp’s categories. Google Places names its categories differently, so each Google category takes the 15 scores of the Yelp category whose description is closest in meaning. A venue’s profile is the average over its categories, and an area’s score in a year is the average over its active venues.",
      // "Review dates are the only evidence of when a venue operated, so a venue counts as active from the year of its first review to the year of its last (about 658.6 million reviews, through September 2021). Scores average venues, not reviews.",
    ],
    pipelineLabel: "Data pipeline",
    pipeline: [
      {
        art: "pipe-yelp",
        figure: "Yelp",
        word: true,
        title: "Scores mapped from NAICS and Yellow Pages",
        text: "Yelp categories original scores on the 15 dimensions.",
      },
      {
        art: "pipe-categories",
        figure: "4,569",
        title: "Google Places categories",
        text: "Each takes the scores of the Yelp category closest in meaning.",
      },
      {
        art: "pipe-venues",
        figure: "4.96M",
        title: "Venue profiles",
        text: "Category scores averaged per venue; active between first and last review year (658.6M reviews).",
      },
      {
        art: "pipe-zip",
        figure: "32,083",
        title: "ZIP areas",
        text: "Active venues averaged by area and year, with venue and category counts retained.",
      },
    ],
  },
  dimensions: {
    title: "Fifteen dimensions, three theoretical families",
    source: "The descriptions above are quoted from Silver & Clark (2016), Scenescapes, chapter 2.",
    rampLabel:
      "Shared color key: seven classes from teal for lower expression to vermilion for higher expression",
    rampLow: "Lower",
    rampHigh: "Higher",
    rampNote:
      "Each state is colored by its mean score in 2021, relative to the median state; teal is lower and vermilion higher. The atlas shows the same scores for ZIP code areas.",
    openOnMap: (name: string) => `Open ${name} on the map`,
    mapAlt: (name: string) => `Map of ${name} scores by U.S. state, 2021`,
    /** Region note under each dimension, built from the regional means. */
    regionNote: (hi: string, hiMean: string, lo: string, loMean: string, gap: string) =>
      `Highest in ${hi} (${hiMean}), lowest in ${lo} (${loMean}); a gap of ${gap} points on a 1–5 scale.`,
    regions: ["the Northeast", "the Southeast", "the Midwest", "the South Central states", "the West"],
  },
  reading: {
    title: "Reading the map",
    paragraphs: [
      "The map shows the Scenes scores, for each dimension, in the H3 hexagonal grid cells and zip codes. By default it shows a fixed scale (Absolute), with seven equal-width classes between 2 and 4, with 3 meaning neutral with respect to that scene. To compare between areas, the Relative view shows the z-score on that scenes dimension, with seven bands at 0.5, 1 and 2 standard deviations around the average of the areas shown (teal below, vermilion above).",
      "By clicking on the different areas, you can see their scenes scores and how they compare to others, how it evolved over time (2015-2021) and how many venues it has."
      // "Scores run from 1 to 5, with 3 as the neutral midpoint, and most areas lie close to 3. The map opens on a fixed scale (Absolute): seven equal-width classes between 2 and 4, so pale means close to neutral. Because most areas are close to 3, many are pale; the Relative view instead compares areas with each other, with seven bands at 0.5, 1 and 2 standard deviations around the average of the areas shown (teal below, vermilion above). The legend gives the class boundaries, the selection panel states each area’s distance from 3, and scores keep their original numerical values. Gray areas have no data for the selected year, and hatched areas rest on fewer than ten venues.",
      // "These indicators describe the observed amenity environment. They are not surveys of residents’ beliefs or identities. Small venue counts deserve additional care; the explorer flags fewer than ten venues without treating that value as a validated reliability threshold. ZCTAs are Census statistical areas, not USPS delivery zones; this explorer uses the pipeline’s 2025 TIGER/Line ZCTA520 boundaries.",
    ],
  },
  citation: {
    kicker: "Paper & release",
    title: "The research behind the dataset.",
    cardEyebrow: "MANUSCRIPT",
    paperTitle:
      "Spatiotemporal cultural scene indicators for the United States from Google Places data",
    authors:
      "Gustavo H. Santos, Daniel Silver, Terry N. Clark, and Thiago H. Silva.",
    release:
      "The dataset (version 1.0.0) is deposited on Zenodo, doi:10.5281/zenodo.23645534. Cite the dataset record and its version.",
    dataButton: "Dataset on Zenodo",
    codeButton: "Source code on GitHub",
    theoryCredit: "Theoretical foundation: Silver & Clark (2016), ",
    theoryBook: "Scenescapes: How Qualities of Place Shape Social Life.",
  },
  contact: {
    kicker: "Contact",
    title: "Contact",
    text: "Contact the corresponding author, Gustavo H. Santos.",
    button: "Email the corresponding author",
  },
  footer:
    "Cultural Scenes Dataset · 2015–2021 · Boundaries: U.S. Census TIGER/Line ZCTA520 · Venue data: Google Places, via the UCSD McAuley Lab Google Local Reviews (2021) · Data: CC BY-NC 4.0 ·\n Interface, artwork and parts of the code were produced with AI tools (Codex, Claude) under the authors’ direction;",
  backToTop: "Back to top ↑",
};
