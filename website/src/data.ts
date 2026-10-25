import type { FeatureCollection } from "geojson";
export interface RecordRow {
  scores: number[];
  n_venues: number;
  n_categories: number;
}
export type YearData = Record<string, RecordRow>;
export interface Manifest {
  years: number[];
  dimensions: string[];
  geometry: string;
  states: string;
  cities: string;
  annual: Record<string, string>;
  provenance: string;
  boundaryVintage: number;
}
const base = (
  import.meta.env.VITE_DATA_BASE_URL || `${import.meta.env.BASE_URL}data/`
).replace(/\/?$/, "/");
export async function readJSON<T>(path: string): Promise<T> {
  const response = await fetch(new URL(path, new URL(base, document.baseURI)));
  if (!response.ok)
    throw new Error(
      `Could not load ${path} (${response.status}). Run the data preparation command; see website/README.md.`,
    );
  try {
    return (await response.json()) as T;
  } catch {
    throw new Error(
      `Invalid or missing ${path}. Run data preparation; see website/README.md.`,
    );
  }
}
export const cache = new Map<number, Promise<YearData>>();
export function loadYear(year: number, manifest: Manifest) {
  if (!cache.has(year))
    cache.set(
      year,
      readJSON<YearData>(manifest.annual[year]).catch((e) => {
        cache.delete(year);
        throw e;
      }),
    );
  return cache.get(year)!;
}
export interface Assets {
  manifest: Manifest;
  geometry: FeatureCollection;
  states: FeatureCollection;
  cities: FeatureCollection;
}
export async function loadAssets(): Promise<Assets> {
  const manifest = await readJSON<Manifest>("manifest.json");
  const [geometry, states, cities] = await Promise.all([
    readJSON<FeatureCollection>(manifest.geometry),
    readJSON<FeatureCollection>(manifest.states),
    readJSON<FeatureCollection>(manifest.cities),
  ]);
  return { manifest, geometry, states, cities };
}
export interface Series {
  years: number[];
  values: Record<string, (number | null)[]>;
}
export interface Summary {
  years: number[];
  mean: Record<string, number[]>;
}
const seriesCache = new Map<string, Promise<Series>>();
/** Per-dimension area x year scores; optional, used only for the selection sparkline. */
export function loadSeries(dimension: string) {
  if (!seriesCache.has(dimension))
    seriesCache.set(
      dimension,
      readJSON<Series>(`series/${dimension}.json`).catch((e) => {
        seriesCache.delete(dimension);
        throw e;
      }),
    );
  return seriesCache.get(dimension)!;
}
export const loadSummary = () => readJSON<Summary>("summary.json");
