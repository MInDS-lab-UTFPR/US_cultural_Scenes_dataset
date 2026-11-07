export const families = [
  "Theatricality",
  "Authenticity",
  "Legitimacy",
] as const;
/** What each family is about, in plain words (from the Scenes Theory description in the manuscript). */
export const familyBlurbs = [
  "Styles of public performance and self-presentation.",
  "What makes a place or an identity feel genuine or fake.",
  "The principles by which ways of life are judged right or wrong.",
] as const;
/** Meaning of the lower and higher end of each 1–5 score. */
const ends: Record<string, [string, string]> = {
  Glamour: ["More ordinary", "More glamorous"],
  Neighborliness: ["More socially distant", "More neighborly"],
  Transgression: ["More conventional", "More transgressive"],
  Formality: ["More informal", "More formal"],
  Exhibitionism: ["More reserved", "More exhibitionistic"],
  Locality: ["More global or non-local", "More locally rooted"],
  Ethnicity: ["Less ethnically marked", "More ethnically marked"],
  State: ["Less state-oriented", "More state-oriented"],
  Corporateness: ["More independent", "More corporate"],
  Rationality: ["Less rationalized", "More rationalized"],
  Tradition: ["More novel", "More traditional"],
  "Self-Expression": ["More prescribed", "More self-expressive"],
  Charisma: ["More routine", "More charismatic"],
  Egalitarian: ["Less egalitarian", "More egalitarian"],
  Utilitarian: ["Less utilitarian", "More utilitarian"],
};
const neutral = "#f5f3ed";
export const dimensions = [
  [
    "Glamour",
    0,
    "Style, allure, sophistication, fashion, and attractive outward presentation.",
    "#456c91",
    "#bd7055",
  ],
  [
    "Neighborliness",
    0,
    "Interpersonal warmth, familiarity, sociability, and community-oriented interaction.",
    "#49788b",
    "#bc7955",
  ],
  [
    "Transgression",
    0,
    "Challenging or departing from conventional styles, behaviors, and social expectations.",
    "#586c98",
    "#bc685b",
  ],
  [
    "Formality",
    0,
    "Convention, ceremony, rules, and regulated modes of appearance and conduct.",
    "#4d718e",
    "#b97762",
  ],
  [
    "Exhibitionism",
    0,
    "Visibility, display, performance, and attracting the attention of others.",
    "#526894",
    "#c2745b",
  ],
  [
    "Locality",
    1,
    "Cultural meanings grounded in a particular place and in locally rooted identity.",
    "#3c7c7c",
    "#bd7857",
  ],
  [
    "Ethnicity",
    1,
    "Cultural meanings grounded in ethnic heritage, customs, traditions, or collective identity. It describes the amenities, not the ethnicity of residents.",
    "#467e78",
    "#b97d50",
  ],
  [
    "State",
    1,
    "Meanings grounded in state or national institutions, identities, symbols, or traditions. It is about the nation-state, not a geographic state code.",
    "#397887",
    "#b98255",
  ],
  [
    "Corporateness",
    1,
    "Formal organizations, established brands, and standardized organizational identities.",
    "#4b7b82",
    "#b57960",
  ],
  [
    "Rationality",
    1,
    "Reason, knowledge, planning, and deliberate choice.",
    "#467585",
    "#b78359",
  ],
  [
    "Tradition",
    2,
    "Inherited customs, historical continuity, and established ways of doing things.",
    "#626c91",
    "#bb7e4f",
  ],
  [
    "Self-Expression",
    2,
    "Individuality, originality, creativity, and acting in one’s own way.",
    "#696b94",
    "#bf7954",
  ],
  [
    "Charisma",
    2,
    "Exceptional personalities, distinctive personal authority, or extraordinary qualities.",
    "#5d7293",
    "#bf814e",
  ],
  [
    "Egalitarian",
    2,
    "Equality, reciprocal respect, and universal treatment of persons.",
    "#62788d",
    "#b97b53",
  ],
  [
    "Utilitarian",
    2,
    "Practical usefulness, efficiency, productivity, and achievement of concrete ends.",
    "#6c7291",
    "#b98250",
  ],
].map(([name, family, description, low, high]) => ({
  name: name as string,
  family: family as number,
  description: description as string,
  low: low as string,
  high: high as string,
  lowLabel: ends[name as string][0],
  highLabel: ends[name as string][1],
  neutral,
}));
export type Dimension = (typeof dimensions)[number];
export function colorFor(
  score: number | null | undefined,
  d: Dimension,
): string {
  if (score == null || !Number.isFinite(score)) return "#d9dbd7";
  const a = score <= 3 ? d.low : d.neutral,
    b = score <= 3 ? d.neutral : d.high;
  const t = Math.max(0, Math.min(1, score <= 3 ? score - 2 : score - 3));
  const rgb = (s: string) =>
    [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  return (
    "#" +
    rgb(a)
      .map((v, i) =>
        Math.round(v + (rgb(b)[i] - v) * t)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
