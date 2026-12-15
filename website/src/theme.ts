import { useSyncExternalStore } from "react";
import type { Dimension } from "./dimensions";
import type { MapTheme } from "./MapView";

const narrowQuery = "(max-width: 860px)";
export const useNarrow = () =>
  useSyncExternalStore(
    (l) => {
      const m = matchMedia(narrowQuery);
      m.addEventListener("change", l);
      return () => m.removeEventListener("change", l);
    },
    () => matchMedia(narrowQuery).matches,
  );

/** Paper & Ink: blue -> unbleached stock -> red (a colour-blind-safe diverging scale). */
const scale = { low: "#2166ac", neutral: "#c8ccb9", high: "#c1272d" };
export const recolor = (d: Dimension): Dimension => ({ ...d, ...scale });

const map: Partial<MapTheme> = {
  background: "#f3e9cf",
  land: "#f3e9cf",
  noData: "#b9b8b0",
  edge: "#f3ead3",
  stateEdge: "#8c8794",
  selection: "#1b1f45",
  basemapOpacity: 0.16,
};
export function mapThemeFor(narrow: boolean): Partial<MapTheme> {
  return {
    ...map,
    padding: narrow
      ? { top: 24, bottom: 24, left: 16, right: 16 }
      : { top: 20, bottom: 20, left: 440, right: 40 },
  };
}
