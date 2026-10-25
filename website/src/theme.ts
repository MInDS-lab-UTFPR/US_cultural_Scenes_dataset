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
const scale = { low: "#3a8486", neutral: "#f0e6cc", high: "#dd4420" };
export const recolor = (d: Dimension): Dimension => ({ ...d, ...scale });

const map: Partial<MapTheme> = {
  background: "#f3ead3",
  land: "#f3ead3",
  noData: "#e2d7ba",
  edge: "#f3ead3",
  stateEdge: "#1b1f45",
  selection: "#1b1f45",
  basemapOpacity: 0.16,
};
export function mapThemeFor(narrow: boolean): Partial<MapTheme> {
  return {
    ...map,
    padding: narrow
      ? { top: 24, bottom: 24, left: 16, right: 16 }
      : { top: 40, bottom: 120, left: 360, right: 150 },
  };
}
