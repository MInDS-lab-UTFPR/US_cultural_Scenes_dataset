export const families = [
  "Theatricality",
  "Authenticity",
  "Legitimacy",
] as const;
const neutral = "#f5f3ed";
export const dimensions = [
  [
    "Glamour",
    0,
    "Prestige, style, and dazzling forms of presentation.",
    "#456c91",
    "#bd7055",
  ],
  [
    "Neighborliness",
    0,
    "Warm, intimate, face-to-face social interaction.",
    "#49788b",
    "#bc7955",
  ],
  [
    "Transgression",
    0,
    "Challenging conventional styles, behavior, or appearance.",
    "#586c98",
    "#bc685b",
  ],
  [
    "Formality",
    0,
    "Ritualized, rule-governed, ceremonial presentation.",
    "#4d718e",
    "#b97762",
  ],
  [
    "Exhibitionism",
    0,
    "Self-display, visibility, and being noticed by others.",
    "#526894",
    "#c2745b",
  ],
  [
    "Locality",
    1,
    "Rootedness in a particular local place.",
    "#3c7c7c",
    "#bd7857",
  ],
  [
    "Ethnicity",
    1,
    "Ethnic cultural symbolism expressed by amenities—not residents’ ethnicity.",
    "#467e78",
    "#b97d50",
  ],
  [
    "State",
    1,
    "National or state institutional identity—not a geographic state code.",
    "#397887",
    "#b98255",
  ],
  [
    "Corporateness",
    1,
    "Large organizations, recognizable brands, and standardized corporate forms.",
    "#4b7b82",
    "#b57960",
  ],
  [
    "Rationality",
    1,
    "Knowledge, expertise, and intellectual activity as sources of authenticity.",
    "#467585",
    "#b78359",
  ],
  [
    "Tradition",
    2,
    "Continuity, inherited practice, and traditional authority.",
    "#626c91",
    "#bb7e4f",
  ],
  [
    "Self-Expression",
    2,
    "Individuality, creativity, and doing things in one’s own way.",
    "#696b94",
    "#bf7954",
  ],
  [
    "Charisma",
    2,
    "Authority associated with exceptional leaders, stars, or admired figures.",
    "#5d7293",
    "#bf814e",
  ],
  [
    "Egalitarian",
    2,
    "Equal respect, reciprocity, and equal-status interaction.",
    "#62788d",
    "#b97b53",
  ],
  [
    "Utilitarian",
    2,
    "Practical usefulness, efficiency, and goal-oriented action.",
    "#6c7291",
    "#b98250",
  ],
].map(([name, family, description, low, high]) => ({
  name: name as string,
  family: family as number,
  description: description as string,
  low: low as string,
  high: high as string,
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
