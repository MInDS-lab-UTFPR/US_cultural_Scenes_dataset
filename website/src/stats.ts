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
export const classColors = (d: Dimension, n = CLASS_COUNT) =>
  Array.from({ length: n }, (_, i) => colorFor(2 + (2 * i) / (n - 1), d));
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
export function histogram(sorted: number[], bins = 36) {
  if (!sorted.length) return { min: 0, max: 1, counts: [] as number[] };
  const min = sorted[Math.floor(sorted.length * 0.01)],
    max = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))],
    span = max - min || 1,
    counts = new Array<number>(bins).fill(0);
  for (const v of sorted) {
    if (v < min || v > max) continue;
    counts[Math.min(bins - 1, Math.floor(((v - min) / span) * bins))]++;
  }
  return { min, max, counts };
}
