import { colorFor, type Dimension } from "./dimensions";
export const CLASS_COUNT = 7;
/** Upper edges between quantile classes: CLASS_COUNT - 1 strictly increasing values. */
export function quantileBreaks(sorted: number[], n = CLASS_COUNT): number[] {
  if (!sorted.length) return [];
  const breaks: number[] = [];
  for (let k = 1; k < n; k++) {
    let v = sorted[Math.min(sorted.length - 1, Math.floor((k * sorted.length) / n))];
    if (breaks.length && v <= breaks[breaks.length - 1])
      v = breaks[breaks.length - 1] + 1e-6;
    breaks.push(v);
  }
  return breaks;
}
/**
 * Diverging colors centered on the theoretical neutral (3): each class takes the
 * color for its midpoint's distance from 3, scaled by `reach` (the deviation that
 * counts as fully saturated) with a mild gamma so mid classes stay distinguishable.
 */
export function classColors(
  d: Dimension,
  breaks: number[] = [],
  min = 2,
  max = 4,
  n = CLASS_COUNT,
  reach?: number,
) {
  if (breaks.length !== n - 1)
    return Array.from({ length: n }, (_, i) => colorFor(2 + (2 * i) / (n - 1), d));
  const scale = Math.max(reach ?? Math.max(Math.abs(min - 3), Math.abs(max - 3)), 0.05);
  return Array.from({ length: n }, (_, i) => {
    const lo = i === 0 ? min : breaks[i - 1],
      hi = i === n - 1 ? max : breaks[i],
      x = ((lo + hi) / 2 - 3) / scale,
      t = Math.sign(x) * Math.min(1, Math.abs(x)) ** 0.8;
    return colorFor(3 + t, d);
  });
}
export const classIndex = (score: number, breaks: number[]) => {
  let i = 0;
  while (i < breaks.length && score >= breaks[i]) i++;
  return i;
};
/** Share of values strictly below the score, 0–100. */
export function percentileOf(score: number, sorted: number[]) {
  let lo = 0,
    hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < score) lo = mid + 1;
    else hi = mid;
  }
  return sorted.length ? (100 * lo) / sorted.length : 0;
}
export function histogram(
  sorted: number[],
  bins = 36,
  range?: [number, number],
) {
  if (!sorted.length) return { min: 0, max: 1, counts: [] as number[] };
  const min = range ? range[0] : sorted[Math.floor(sorted.length * 0.01)],
    max = range
      ? range[1]
      : sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))],
    span = max - min || 1,
    counts = new Array<number>(bins).fill(0);
  for (const v of sorted) {
    if (v < min || v > max) continue;
    counts[Math.min(bins - 1, Math.floor(((v - min) / span) * bins))]++;
  }
  return { min, max, counts };
}
/** Equal-width classes over the full 2–4 range, centered on the theoretical neutral 3. */
export const ABSOLUTE_RANGE: [number, number] = [2, 4];
export const absoluteBreaks = (n = CLASS_COUNT) =>
  Array.from({ length: n - 1 }, (_, i) => 2 + (2 * (i + 1)) / n);
/** Fixed standard-deviation bands, expressed in the source score units. */
export const Z_BREAKS = [-2, -1, -0.5, 0.5, 1, 2];
export function meanAndSd(values: number[]) {
  const mean = values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : 0;
  const variance = values.length
    ? values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length
    : 0;
  return { mean, sd: Math.sqrt(variance) };
}
/** Absolute classes retain the neutral score scale; relative classes use z-score bands. */
export function buildClasses(
  values: (number | null | undefined)[],
  d: Dimension,
  absolute = false,
) {
  const sorted = values
    .filter((v): v is number => v != null && Number.isFinite(v))
    .sort((a, b) => a - b);
  if (!sorted.length) return { sorted, classes: undefined };
  const { mean, sd } = meanAndSd(sorted);
  const bandScale = sd || 1e-6;
  const breaks = absolute
    ? absoluteBreaks()
    : Z_BREAKS.map((z) => mean + z * bandScale);
  return {
    sorted,
    classes: {
      breaks,
      colors: classColors(d),
      mean,
      sd,
    },
  };
}
