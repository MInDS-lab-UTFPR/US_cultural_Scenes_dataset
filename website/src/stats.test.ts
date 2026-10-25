import { describe, it, expect } from "vitest";
import { classIndex, percentileOf, quantileBreaks } from "./stats";
describe("quantile classes", () => {
  const sorted = Array.from({ length: 700 }, (_, i) => 2 + i / 350);
  it("splits into seven equally populated classes with increasing edges", () => {
    const b = quantileBreaks(sorted);
    expect(b).toHaveLength(6);
    expect(b.every((v, i) => i === 0 || v > b[i - 1])).toBe(true);
    const counts = new Array(7).fill(0);
    for (const v of sorted) counts[classIndex(v, b)]++;
    for (const c of counts) expect(c).toBe(100);
  });
  it("keeps edges strictly increasing when values tie", () => {
    const b = quantileBreaks(new Array(100).fill(3));
    expect(b.every((v, i) => i === 0 || v > b[i - 1])).toBe(true);
  });
  it("computes percentiles", () => {
    expect(percentileOf(3, [1, 2, 3, 4])).toBe(50);
    expect(percentileOf(0, [1, 2, 3, 4])).toBe(0);
  });
});
