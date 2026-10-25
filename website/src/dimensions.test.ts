import { describe, it, expect } from "vitest";
import { dimensions, colorFor } from "./dimensions";
describe("fixed diverging palette", () => {
  for (const d of dimensions)
    it(`${d.name}: neutral, endpoints, saturation, and missing values`, () => {
      expect(colorFor(3, d)).toBe(d.neutral);
      expect(colorFor(2, d)).toBe(d.low);
      expect(colorFor(4, d)).toBe(d.high);
      expect(colorFor(1, d)).toBe(d.low);
      expect(colorFor(5, d)).toBe(d.high);
      expect(colorFor(null, d)).toBe("#d9dbd7");
      expect(colorFor(NaN, d)).toBe("#d9dbd7");
      const channels = (s: string) =>
        [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
      for (const [score, a, b] of [
        [2.5, d.low, d.neutral],
        [3.5, d.neutral, d.high],
      ] as const) {
        expect(channels(colorFor(score, d))).toEqual(
          channels(a).map((v, i) => Math.round((v + channels(b)[i]) / 2)),
        );
      }
    });
  it("has fifteen unique dimensions in three equal families", () => {
    expect(new Set(dimensions.map((d) => d.name)).size).toBe(15);
    for (let family = 0; family < 3; family++)
      expect(dimensions.filter((d) => d.family === family)).toHaveLength(5);
  });
});
