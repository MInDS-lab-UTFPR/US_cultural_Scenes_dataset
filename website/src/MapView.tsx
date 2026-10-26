import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl, {
  type Map as GLMap,
  type MapMouseEvent,
  type ExpressionSpecification,
} from "maplibre-gl";
import type { Assets, YearData } from "./data";
import type { Dimension } from "./dimensions";
interface Props {
  region: "main" | "alaska" | "hawaii";
  assets: Assets;
  data: YearData;
  dimension: Dimension;
  dimensionIndex: number;
  year: number;
  selected: string | null;
  onSelect: (id: string) => void;
  onError: (message: string) => void;
  theme?: Partial<MapTheme>;
  classes?: { breaks: number[]; colors: string[] };
  hexData?: YearData;
  hexClasses?: { breaks: number[]; colors: string[] };
  onZoomMode?: (generalized: boolean) => void;
}
/** Zoom below which the hexagon overview is drawn instead of ZIP areas. */
export const HEX_ZOOM = 4.8;
const regionOf = (f: { geometry: { type: string; coordinates: unknown } | null }) => {
  const g = f.geometry;
  if (!g || (g.type !== "Polygon" && g.type !== "MultiPolygon")) return null;
  const c = g.coordinates as number[][][] | number[][][][];
  const point = g.type === "Polygon" ? (c as number[][][])[0]?.[0] : (c as number[][][][])[0]?.[0]?.[0];
  if (!point) return null;
  const [lon, lat] = point;
  return lat > 50 && (lon < -130 || lon > 170)
    ? "alaska"
    : lat < 30 && lon < -140
      ? "hawaii"
      : "main";
};
export interface MapTheme {
  background: string;
  land: string;
  noData: string;
  edge: string;
  stateEdge: string;
  selection: string;
  basemapOpacity: number;
  basemapBrightnessMax: number;
  basemapSaturation: number;
  padding: { top: number; bottom: number; left: number; right: number };
}
export const defaultTheme: MapTheme = {
  background: "#e5ecec",
  land: "#f0efea",
  noData: "#d9dbd7",
  edge: "#ffffff",
  stateEdge: "#777f7a",
  selection: "#253d43",
  basemapOpacity: 0.8,
  basemapBrightnessMax: 1,
  basemapSaturation: -1,
  padding: { top: 40, bottom: 140, left: 320, right: 100 },
};
const extents = {
  main: [
    [-125, 24],
    [-66, 50],
  ],
  alaska: [
    [-170, 51],
    [-130, 72],
  ],
  hawaii: [
    [-160.5, 18.8],
    [-154.5, 22.5],
  ],
} as const;
export default function MapView(p: Props) {
  const host = useRef<HTMLDivElement>(null),
    map = useRef<GLMap | null>(null),
    latest = useRef(p),
    [ready, setReady] = useState(false),
    [basemapUnavailable, setBasemapUnavailable] = useState(false),
    resetRef = useRef<(() => void) | null>(null),
    markerRef = useRef<maplibregl.Marker | null>(null),
    hadSelection = useRef(false);
  latest.current = p;
  const theme = { ...defaultTheme, ...p.theme };
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const geometry = useMemo(
    () => ({
      ...p.assets.geometry,
      features: p.assets.geometry.features.filter((f) => {
        const g = f.geometry;
        if (!g) return false;
        if (g.type !== "Polygon" && g.type !== "MultiPolygon") return false;
        const point =
          g.type === "Polygon"
            ? g.coordinates[0]?.[0]
            : g.coordinates[0]?.[0]?.[0];
        if (!point) return false;
        const [lon, lat] = point;
        const region =
          lat > 50 && (lon < -130 || lon > 170)
            ? "alaska"
            : lat < 30 && lon < -140
              ? "hawaii"
              : "main";
        return region === p.region;
      }),
    }),
    [p.assets.geometry, p.region],
  );
  const hexGeometry = useMemo(
    () =>
      p.assets.hexes
        ? {
            ...p.assets.hexes,
            features: p.assets.hexes.features.filter(
              (f) => regionOf(f as never) === p.region,
            ),
          }
        : undefined,
    [p.assets.hexes, p.region],
  );
  useEffect(() => {
    setReady(false);
    setBasemapUnavailable(false);
    let m: GLMap;
    try {
      m = new maplibregl.Map({
        container: host.current!,
        style: {
          version: 8,
          sources: {},
          layers: [
            {
              id: "background",
              type: "background",
              paint: { "background-color": theme.background },
            },
          ],
        },
        attributionControl: false,
        dragRotate: false,
        touchPitch: false,
        renderWorldCopies: false,
        localIdeographFontFamily: "sans-serif",
      });
    } catch (error) {
      latest.current.onError(
        "Map rendering requires WebGL. Enable hardware acceleration or try another browser.",
      );
      return;
    }
    map.current = m;
    m.touchZoomRotate.disableRotation();
    const reset = () =>
      m.fitBounds(
        extents[p.region] as unknown as [[number, number], [number, number]],
        {
          padding: p.region === "main" ? theme.padding : 15,
          duration: 0,
        },
      );
    resetRef.current = reset;
    m.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution: "U.S. Census Bureau · Natural Earth",
      }),
      "bottom-right",
    );
    if (p.region === "main")
      m.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        "bottom-right",
      );
    let basemapFailed = false;
    const popup = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12,
      maxWidth: "340px",
    });
    m.on("load", () => {
      m.addSource("states", { type: "geojson", data: p.assets.states });
      m.addLayer({
        id: "land",
        type: "fill",
        source: "states",
        paint: { "fill-color": theme.land },
      });
      m.addSource("basemap", {
        type: "raster",
        tiles: [
          import.meta.env.VITE_BASEMAP_TILE_URL ||
            "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        ],
        tileSize: 256,
        maxzoom: 19,
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      });
      m.addLayer({
        id: "basemap",
        type: "raster",
        source: "basemap",
        paint: {
          "raster-saturation": theme.basemapSaturation,
          "raster-contrast": -0.15,
          "raster-brightness-max": theme.basemapBrightnessMax,
          "raster-opacity": theme.basemapOpacity,
        },
      });
      m.addSource("areas", {
        type: "geojson",
        data: geometry,
        promoteId: "geo_id",
        tolerance: 0.5,
      });
      if (hexGeometry) {
        m.addSource("hexes", {
          type: "geojson",
          data: hexGeometry,
          promoteId: "geo_id",
        });
        m.addLayer({
          id: "hexes",
          type: "fill",
          source: "hexes",
          paint: {
            "fill-color": theme.noData,
            "fill-opacity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              3,
              0.97,
              HEX_ZOOM - 0.4,
              0.97,
              HEX_ZOOM + 0.4,
              0,
            ],
          },
        });
      }
      m.addLayer({
        id: "areas",
        type: "fill",
        source: "areas",
        paint: {
          "fill-color": theme.noData,
          "fill-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            3,
            hexGeometry ? 0.004 : 0.97,
            HEX_ZOOM - 0.4,
            hexGeometry ? 0.004 : 0.97,
            HEX_ZOOM + 0.4,
            ["case", ["==", ["feature-state", "lowN"], true], 0.38, 0.97],
            10,
            ["case", ["==", ["feature-state", "lowN"], true], 0.4, 0.85],
          ],
        },
      });
      const hatch = new Uint8Array(8 * 8 * 4),
        ink = [1, 3, 5].map((i) => parseInt(theme.selection.slice(i, i + 2), 16));
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++)
          if ((x + y) % 4 === 0) hatch.set([...ink, 110], (y * 8 + x) * 4);
      m.addImage("hatch", { width: 8, height: 8, data: hatch });
      m.addLayer({
        id: "areas-lown",
        type: "fill",
        source: "areas",
        paint: {
          "fill-pattern": "hatch",
          "fill-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            4.2,
            0,
            6,
            ["case", ["==", ["feature-state", "lowN"], true], 0.55, 0],
          ],
        },
      });
      m.addLayer({
        id: "edges",
        type: "line",
        source: "areas",
        paint: {
          "line-color": theme.edge,
          "line-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            3,
            0.05,
            9,
            0.5,
          ],
          "line-width": 0.5,
        },
      });
      m.addLayer({
        id: "state-edges",
        type: "line",
        source: "states",
        paint: {
          "line-color": theme.stateEdge,
          "line-opacity": 0.55,
          "line-width": 0.8,
        },
      });
      m.addLayer({
        id: "selection-halo",
        type: "line",
        source: "areas",
        paint: {
          "line-color": theme.background,
          "line-width": 8,
          "line-opacity": 0.9,
        },
        filter: ["==", ["get", "geo_id"], ""],
      });
      m.addLayer({
        id: "selection",
        type: "line",
        source: "areas",
        paint: { "line-color": theme.selection, "line-width": 3 },
        filter: ["==", ["get", "geo_id"], ""],
      });
      // DOM labels avoid remote glyph/font requests and remain legible over polygons.
      const labels: { element: HTMLElement; rank: number }[] = [];
      for (const f of p.assets.cities.features) {
        if (!f.geometry || f.geometry.type !== "Point") continue;
        const [lon, lat] = f.geometry.coordinates;
        const region =
          lon < -130 && lat > 45
            ? "alaska"
            : lon < -140 && lat < 30
              ? "hawaii"
              : "main";
        if (region !== p.region) continue;
        const label = document.createElement("span");
        label.className = `city-label city-rank-${Math.min(f.properties?.rank ?? 4, 3)}`;
        label.textContent = f.properties?.name;
        new maplibregl.Marker({ element: label, anchor: "center" })
          .setLngLat([lon, lat])
          .addTo(m);
        labels.push({ element: label, rank: f.properties?.rank ?? 4 });
      }
      const stateLabels: HTMLElement[] = [];
      if (p.region === "main")
        for (const f of p.assets.states.features) {
          const name = String(f.properties?.name ?? "");
          if (!f.geometry || ["Alaska", "Hawaii", "District of Columbia", "Rhode Island", "Delaware", "Puerto Rico", "Vermont", "New Hampshire", "Massachusetts", "Connecticut", "New Jersey", "Maryland", "West Virginia"].includes(name))
            continue;
          const parts: number[][][][] =
            f.geometry.type === "Polygon"
              ? [f.geometry.coordinates as number[][][]]
              : f.geometry.type === "MultiPolygon"
                ? (f.geometry.coordinates as number[][][][])
                : [];
          let best: number[] | null = null,
            bestArea = 0;
          for (const part of parts) {
            const xs = part[0].map((q) => q[0]),
              ys = part[0].map((q) => q[1]),
              box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
              area = (box[2] - box[0]) * (box[3] - box[1]);
            if (area > bestArea) {
              bestArea = area;
              best = box;
            }
          }
          if (!best || bestArea < 16) continue;
          const el = document.createElement("span");
          el.className = "state-label";
          el.textContent = name;
          new maplibregl.Marker({ element: el, anchor: "center" })
            .setLngLat([(best[0] + best[2]) / 2, (best[1] + best[3]) / 2])
            .addTo(m);
          stateLabels.push(el);
        }
      /** Greedy label placement: city labels first, then state names; overlaps are hidden. */
      const declutter = () => {
        const candidates: { el: HTMLElement; prio: number }[] = [];
        for (const el of stateLabels)
          if (el.style.visibility !== "hidden") candidates.push({ el, prio: 1.5 });
        for (const l of labels)
          if (l.element.style.visibility === "visible")
            candidates.push({ el: l.element, prio: l.rank });
        candidates.sort((x, y) => x.prio - y.prio);
        const placed: DOMRect[] = [];
        for (const { el } of candidates) {
          const r = el.getBoundingClientRect(),
            clash = placed.some(
              (q) =>
                r.left < q.right + 3 &&
                r.right > q.left - 3 &&
                r.top < q.bottom + 2 &&
                r.bottom > q.top - 2,
            );
          if (clash) el.style.visibility = "hidden";
          else placed.push(r);
        }
      };
      const updateLabels = () => {
        for (const el of stateLabels)
          el.style.visibility = m.getZoom() < 4.4 ? "visible" : "hidden";
        const rank = m.getZoom() < 4.2 ? 1 : m.getZoom() < 5 ? 2 : m.getZoom() < 7 ? 3 : 4;
        for (const label of labels)
          label.element.style.visibility =
            label.rank <= rank ? "visible" : "hidden";
        declutter();
      };
      m.on("zoom", updateLabels);
      m.on("moveend", updateLabels);
      reset();
      updateLabels();
      setReady(true);
    });
    let hovered: string | null = null;
    const move = (e: MapMouseEvent) => {
      if (!m.getLayer("areas")) return;
      const f = m.queryRenderedFeatures(e.point, { layers: ["areas"] })[0];
      if (!f) {
        popup.remove();
        m.getCanvas().style.cursor = "";
        hovered = null;
        return;
      }
      const id = String(f.properties.geo_id),
        v = latest.current,
        record = v.data[id],
        score = record?.scores[v.dimensionIndex];
      m.getCanvas().style.cursor = "pointer";
      const hoverKey = `${id}-${v.year}-${v.dimension.name}`;
      if (hovered === hoverKey && popup.isOpen()) popup.setLngLat(e.lngLat);
      else {
        const el = document.createElement("div");
        el.className = "tooltip";
        const title = document.createElement("strong");
        title.textContent = `ZIP code area ${id} · ${v.year}`;
        el.append(title);
        const body = document.createElement("div");
        if (score == null) body.textContent = "No data";
        else {
          const big = document.createElement("span");
          big.className = "tooltip-score";
          big.textContent = score.toFixed(2);
          const name = document.createElement("span");
          name.className = "tooltip-name";
          name.textContent = v.dimension.name;
          const meta = document.createElement("div");
          meta.className = "tooltip-meta";
          meta.textContent = `${score >= 3 ? "+" : ""}${(score - 3).toFixed(2)} from neutral · ${record.n_venues.toLocaleString()} venues${record.n_venues < 10 ? " · Small sample" : ""}`;
          body.append(big, name, meta);
        }
        el.append(body);
        popup.setLngLat(e.lngLat).setDOMContent(el).addTo(m);
        hovered = hoverKey;
      }
    };
    m.on("mousemove", move);
    m.on("mouseout", () => popup.remove());
    m.on("click", (e) => {
      if (!m.getLayer("areas")) return;
      const f = m.queryRenderedFeatures(e.point, { layers: ["areas"] })[0];
      if (f) latest.current.onSelect(String(f.properties.geo_id));
    });
    const zoomMode = () =>
      latest.current.onZoomMode?.(m.getZoom() < HEX_ZOOM);
    if (p.region === "main") {
      m.on("zoom", zoomMode);
      m.on("load", zoomMode);
    }
    m.on("error", (e) => {
      if ("sourceId" in e && e.sourceId === "basemap") {
        basemapFailed = true;
        setBasemapUnavailable(true);
        return;
      }
      latest.current.onError(e.error.message);
    });
    m.on("sourcedata", (e) => {
      if (e.sourceId === "basemap" && e.isSourceLoaded && !basemapFailed)
        host.current?.setAttribute("data-basemap-ready", "true");
    });
    const resize = new ResizeObserver(() => m.resize());
    resize.observe(host.current!);
    const resetEvent = () => reset();
    host.current!.addEventListener("reset-map", resetEvent);
    return () => {
      resize.disconnect();
      popup.remove();
      host.current?.removeEventListener("reset-map", resetEvent);
      m.remove();
      map.current = null;
    };
  }, [p.assets.manifest, p.region]);
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    (m.getSource("areas") as maplibregl.GeoJSONSource | undefined)?.setData(geometry);
  }, [ready, geometry]);
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    for (const f of geometry.features) {
      const id = String(f.properties?.geo_id),
        row = p.data[id];
      m.setFeatureState(
        { source: "areas", id },
        {
          score: row?.scores[p.dimensionIndex] ?? null,
          lowN: row ? row.n_venues < 10 : false,
        },
      );
    }
    const d = p.dimension;
    const score: ExpressionSpecification = ["number", ["feature-state", "score"], 3];
    const ramp: ExpressionSpecification = p.classes
      ? ([
          "step",
          score,
          p.classes.colors[0],
          ...p.classes.breaks.flatMap((b, k) => [b, p.classes!.colors[k + 1]]),
        ] as ExpressionSpecification)
      : ([
          "interpolate",
          ["linear"],
          score,
          2,
          d.low,
          3,
          d.neutral,
          4,
          d.high,
        ] as ExpressionSpecification);
    m.setPaintProperty("areas", "fill-color", [
      "case",
      ["==", ["feature-state", "score"], null],
      themeRef.current.noData,
      ramp,
    ] as ExpressionSpecification);
  }, [ready, p.data, p.dimension, p.dimensionIndex, p.classes, geometry]);
  useEffect(() => {
    if (ready)
      for (const id of ["selection-halo", "selection"])
        map.current?.setFilter(id, ["==", ["get", "geo_id"], p.selected ?? ""]);
  }, [ready, p.selected]);
  useEffect(() => {
    const m = map.current;
    if (!ready || !m || !hexGeometry || !m.getLayer("hexes")) return;
    for (const f of hexGeometry.features) {
      const id = String(f.properties?.geo_id),
        row = p.hexData?.[id];
      m.setFeatureState(
        { source: "hexes", id },
        { score: row?.scores[p.dimensionIndex] ?? null },
      );
    }
    const score: ExpressionSpecification = ["number", ["feature-state", "score"], 3];
    const c = p.hexClasses;
    m.setPaintProperty("hexes", "fill-color", [
      "case",
      ["==", ["feature-state", "score"], null],
      themeRef.current.noData,
      c
        ? ([
            "step",
            score,
            c.colors[0],
            ...c.breaks.flatMap((b, k) => [b, c.colors[k + 1]]),
          ] as ExpressionSpecification)
        : themeRef.current.noData,
    ] as ExpressionSpecification);
  }, [ready, p.hexData, p.hexClasses, p.dimensionIndex, hexGeometry]);
  useEffect(() => {
    const m = map.current;
    markerRef.current?.remove();
    markerRef.current = null;
    if (!ready || !m) return;
    if (!p.selected) {
      hadSelection.current = false;
      return;
    }
    const feature = geometry.features.find(
      (f) => String(f.properties?.geo_id) === p.selected,
    );
    if (!feature) return;
    hadSelection.current = true;
    let [w, s, e, n] = [Infinity, Infinity, -Infinity, -Infinity];
    const walk = (c: unknown): void => {
      if (typeof (c as number[])[0] === "number") {
        const [x, y] = c as number[];
        w = Math.min(w, x);
        e = Math.max(e, x);
        s = Math.min(s, y);
        n = Math.max(n, y);
      } else for (const part of c as unknown[]) walk(part);
    };
    walk((feature.geometry as { coordinates: unknown }).coordinates);
    // Selecting never zooms out: zoom in to the area if the view is wider than needed,
    // otherwise keep the current zoom and pan only if the area is off-screen.
    if (p.region === "main") {
      const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700;
      const target = m.cameraForBounds(
        [
          [w, s],
          [e, n],
        ],
        { padding: themeRef.current.padding, maxZoom: HEX_ZOOM + 0.8 },
      );
      if (target?.center && target.zoom != null && target.zoom > m.getZoom())
        m.easeTo({ center: target.center, zoom: target.zoom, duration });
      else {
        const point = m.project([(w + e) / 2, (s + n) / 2]),
          box = m.getContainer().getBoundingClientRect(),
          pad = themeRef.current.padding;
        const visible =
          point.x > pad.left &&
          point.x < box.width - pad.right &&
          point.y > pad.top &&
          point.y < box.height - pad.bottom;
        if (!visible)
          m.easeTo({ center: [(w + e) / 2, (s + n) / 2], duration });
      }
    }
    const el = document.createElement("div");
    el.className = "callout";
    el.innerHTML =
      '<i class="callout-dot"></i><span class="callout-line"></span><span class="callout-label"></span>';
    el.querySelector(".callout-label")!.textContent = p.selected;
    markerRef.current = new maplibregl.Marker({ element: el, anchor: "center" })
      .setLngLat([(w + e) / 2, (s + n) / 2])
      .addTo(m);
  }, [ready, p.selected, geometry, p.region]);
  return (
    <div className={`map map-${p.region}`}>
      <div
        ref={host}
        data-ready={ready}
        className="map-canvas"
        aria-label={`${p.region === "main" ? "Contiguous United States" : p.region} cultural scenes map`}
      />
      {p.region === "main" && basemapUnavailable && (
        <div className="basemap-notice" role="status">
          Basemap unavailable. Scene data is still available.
        </div>
      )}
      {p.region !== "main" && (
        <span className="inset-name">
          {p.region === "alaska" ? "Alaska" : "Hawaii"}
        </span>
      )}
      {p.region === "main" && (
        <button
          className="reset-map"
          aria-label="Reset national view"
          onClick={() => host.current?.dispatchEvent(new Event("reset-map"))}
        >
          ⌂
        </button>
      )}
    </div>
  );
}
