import { dimensionText } from "./copy";
export { families, familyBlurbs } from "./copy";
const neutral = "#f5f3ed";
export const dimensions = [
  [
    "Glamour",
    0,
    "#456c91",
    "#bd7055",
  ],
  [
    "Neighborliness",
    0,
    "#49788b",
    "#bc7955",
  ],
  [
    "Transgression",
    0,
    "#586c98",
    "#bc685b",
  ],
  [
    "Formality",
    0,
    "#4d718e",
    "#b97762",
  ],
  [
    "Exhibitionism",
    0,
    "#526894",
    "#c2745b",
  ],
  [
    "Locality",
    1,
    "#3c7c7c",
    "#bd7857",
  ],
  [
    "Ethnicity",
    1,
    "#467e78",
    "#b97d50",
  ],
  [
    "State",
    1,
    "#397887",
    "#b98255",
  ],
  [
    "Corporateness",
    1,
    "#4b7b82",
    "#b57960",
  ],
  [
    "Rationality",
    1,
    "#467585",
    "#b78359",
  ],
  [
    "Tradition",
    2,
    "#626c91",
    "#bb7e4f",
  ],
  [
    "Self-Expression",
    2,
    "#696b94",
    "#bf7954",
  ],
  [
    "Charisma",
    2,
    "#5d7293",
    "#bf814e",
  ],
  [
    "Egalitarian",
    2,
    "#62788d",
    "#b97b53",
  ],
  [
    "Utilitarian",
    2,
    "#6c7291",
    "#b98250",
  ],
].map(([name, family, low, high]) => ({
  name: name as string,
  family: family as number,
  description: dimensionText[name as string].description,
  note: dimensionText[name as string].note,
  low: low as string,
  high: high as string,
  lowLabel: dimensionText[name as string].low,
  highLabel: dimensionText[name as string].high,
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
