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

/** Paper & Ink: faded teal -> unbleached stock -> vermilion, two overprinted inks. */
const scale = { low: "#1f7a80", neutral: "#cdd2c6", high: "#d8321a" };
export const recolor = (d: Dimension): Dimension => ({ ...d, ...scale });

const map: Partial<MapTheme> = {
  background: "#faf6ea",
  land: "#faf6ea",
  noData: "#e2d7ba",
  edge: "#f3ead3",
  stateEdge: "#4a4c68",
  selection: "#1b1f45",
  basemapOpacity: 0.16,
};
export function mapThemeFor(narrow: boolean): Partial<MapTheme> {
  return {
    ...map,
    padding: narrow
      ? { top: 24, bottom: 24, left: 16, right: 16 }
      : { top: 56, bottom: 110, left: 340, right: 100 },
  };
}
