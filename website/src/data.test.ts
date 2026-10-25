import { beforeEach, describe, it, expect, vi } from "vitest";
import { cache, loadYear, type Manifest } from "./data";
const manifest = {
  annual: { "2021": "2021.json", "2015": "2015.json" },
} as unknown as Manifest;
beforeEach(() => {
  cache.clear();
  vi.stubGlobal("document", { baseURI: "http://localhost/" });
});
describe("annual data delivery", () => {
  it("caches by year and preserves leading-zero identifiers and score precision", async () => {
    const rows = {
      "01001": { scores: [3.123456789], n_venues: 7, n_categories: 3 },
    };
    const fetcher = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => rows });
    vi.stubGlobal("fetch", fetcher);
    const [a, b] = await Promise.all([
      loadYear(2021, manifest),
      loadYear(2021, manifest),
    ]);
    expect(a).toBe(b);
    expect(a["01001"].scores[0]).toBe(3.123456789);
    expect(a["99999"]).toBeUndefined();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("keeps different years independent even when responses finish out of order", async () => {
    let resolveOlder!: (v: unknown) => void;
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockImplementationOnce(
          () =>
            new Promise((r) => {
              resolveOlder = r;
            }),
        )
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            "01001": { scores: [4], n_venues: 10, n_categories: 3 },
          }),
        }),
    );
    const older = loadYear(2015, manifest),
      newer = loadYear(2021, manifest);
    expect((await newer)["01001"].scores[0]).toBe(4);
    resolveOlder({
      ok: true,
      json: async () => ({
        "01001": { scores: [2], n_venues: 3, n_categories: 2 },
      }),
    });
    expect((await older)["01001"].scores[0]).toBe(2);
  });
  it("evicts failed requests so retry can succeed", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 404 })
      .mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    vi.stubGlobal("fetch", fetcher);
    await expect(loadYear(2021, manifest)).rejects.toThrow("preparation");
    await expect(loadYear(2021, manifest)).resolves.toEqual({});
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
