"""Render the About-page dimension maps: lower-48 states colored by their 2021 mean score, with
state and main-city names as on the atlas.

Reads public/data/{states.geojson,cities.geojson,states-2021.json} (prepare_states.py); writes
<dimension>.svg into the directory given as the first argument (default: scripts/_svg).
render_state_figures.cjs turns them into public/figures/<dimension>.jpg with the site's font. Colors follow the atlas scale
(teal - stock - vermilion) in seven classes centered on the median state, scaled so the state at
the 90th percentile of distance from the median is fully saturated.
"""

import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
import sys

DATA = ROOT / "public/data"
FIG = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "scripts/_svg"
FIG.mkdir(parents=True, exist_ok=True)
LOW, NEUTRAL, HIGH, PAPER, EDGE = "#12707a", "#c8ccb9", "#cf2f14", "#f3e9cf", "#f3ead3"
W, H, PAD, CLASSES = 1128, 610, 14, 7
SKIP = {"02", "15"}  # Alaska, Hawaii: shown on the atlas, omitted from the overview


def rgb(s):
    return [int(s[i : i + 2], 16) for i in (1, 3, 5)]


def color_for(score):
    a, b = (LOW, NEUTRAL) if score <= 3 else (NEUTRAL, HIGH)
    t = max(0, min(1, score - 2 if score <= 3 else score - 3))
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(rgb(a), rgb(b)))


def class_color(score, reach, center):
    """Seven equal-width classes over [center - reach, center + reach]; the class midpoint sets the color."""
    k = min(CLASSES - 1, max(0, int((score - center + reach) / (2 * reach) * CLASSES)))
    mid = -reach + (k + 0.5) * 2 * reach / CLASSES
    x = mid / reach
    return color_for(3 + math.copysign(min(1, abs(x)) ** 0.8, x))


def albers(lon, lat, lat0=37.5, lon0=-96, p1=29.5, p2=45.5):
    r = math.radians
    n = (math.sin(r(p1)) + math.sin(r(p2))) / 2
    c = math.cos(r(p1)) ** 2 + 2 * n * math.sin(r(p1))
    rho = lambda la: math.sqrt(c - 2 * n * math.sin(r(la))) / n
    th = n * r(lon - lon0)
    return rho(lat) * math.sin(th), rho(lat0) - rho(lat) * math.cos(th)


states = [f for f in json.load(open(DATA / "states.geojson"))["features"] if f["id"] not in SKIP]
data = json.load(open(DATA / "states-2021.json"))


def rings(geom):
    polys = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
    return [r for poly in polys for r in poly]


proj = {f["id"]: [[albers(*pt[:2]) for pt in ring] for ring in rings(f["geometry"])] for f in states}
xs = [x for rs in proj.values() for r in rs for x, _ in r]
ys = [y for rs in proj.values() for r in rs for _, y in r]
scale = min((W - 2 * PAD) / (max(xs) - min(xs)), (H - 2 * PAD) / (max(ys) - min(ys)))
ox = (W - scale * (max(xs) - min(xs))) / 2 - scale * min(xs)
oy = (H - scale * (max(ys) - min(ys))) / 2 + scale * max(ys)
path = {
    sid: " ".join(
        "M" + "L".join(f"{ox + scale * x:.1f},{oy - scale * y:.1f}" for x, y in ring) + "Z"
        for ring in rs
    )
    for sid, rs in proj.items()
}
INK, HALO = "#1b1f45", "#f3e9cf"
NO_STATE_LABEL = {"Alaska", "Hawaii", "District of Columbia", "Rhode Island", "Delaware", "Puerto Rico",
                  "Vermont", "New Hampshire", "Massachusetts", "Connecticut", "New Jersey", "Maryland", "West Virginia"}
CITY_FONT = {0: 25, 1: 25, 2: 22, 3: 19}


def label_box(x, y, text, size, spacing=0.0):
    w = len(text) * (size * 0.56 + spacing)
    return (x - w / 2, y - size * 0.6, x + w / 2, y + size * 0.6)


def build_labels():
    """Greedy placement: top-rank cities first, then states, then smaller cities; overlaps are dropped."""
    cands = []
    for f in cities:
        rank = f["properties"]["rank"]
        lon, lat = f["geometry"]["coordinates"][:2]
        name = " ".join(f["properties"]["name"].replace("Washington,  D.C.", "Washington D.C.").split())
        if rank > 3 or not (-125 < lon < -66 and 24 < lat < 50):
            continue
        x, y = albers(lon, lat)
        cands.append((rank if rank > 1 else 0, "city", name, ox + scale * x, oy - scale * y, CITY_FONT[rank]))
    for f in states:
        name = f["properties"]["name"]
        if name in NO_STATE_LABEL:
            continue
        best, area = None, 0
        for ring_set in ([f["geometry"]["coordinates"]] if f["geometry"]["type"] == "Polygon" else f["geometry"]["coordinates"]):
            pts = [albers(*pt[:2]) for pt in ring_set[0]]
            bx = [min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts)]
            a = (bx[2] - bx[0]) * (bx[3] - bx[1])
            if a > area:
                area, best = a, bx
        if best:
            cx, cy = (best[0] + best[2]) / 2, (best[1] + best[3]) / 2
            cands.append((1.5, "state", name.upper(), ox + scale * cx, oy - scale * cy, 15))
    cands.sort(key=lambda c: c[0])
    placed, out = [], []
    for prio, kind, text, x, y, size in cands:
        spacing = size * 0.22 if kind == "state" else 0
        box = label_box(x, y, text, size, spacing)
        if box[0] < 4 or box[2] > W - 4:
            continue
        if any(box[0] < q[2] + 4 and box[2] > q[0] - 4 and box[1] < q[3] + 2 and box[3] > q[1] - 2 for q in placed):
            continue
        placed.append(box)
        out.append((kind, text, x, y, size, spacing))
    return out


cities = json.load(open(DATA / "cities.geojson"))["features"]
LABELS = build_labels()


def label_svg():
    parts = []
    for kind, text, x, y, size, spacing in LABELS:
        if kind == "city":
            attrs = f'font-size="{size}" font-weight="{700 if size >= 25 else 500}" fill="{INK}"'
        else:
            attrs = (f'font-size="{size}" font-weight="600" letter-spacing="{spacing:.1f}" '
                     f'fill="{INK}" fill-opacity="0.8"')
        parts.append(
            f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="middle" dominant-baseline="central" {attrs}>{text}</text>'
        )
    return (f'<g font-family="\'Source Serif 4 Variable\', Georgia, serif" stroke="{HALO}" stroke-width="5" '
            f'stroke-linejoin="round" paint-order="stroke" pointer-events="none">{"".join(parts)}</g>')


for d, values in data.items():
    if d in ("year", "n_venues"):
        continue
    big = {sid: v for sid, v in values.items() if sid in path and data["n_venues"][sid] >= 1000}
    center = sorted(big.values())[len(big) // 2]
    devs = sorted(abs(v - center) for v in big.values())
    reach = max(0.05, devs[int(0.9 * (len(devs) - 1))])
    body = "".join(
        f'<path d="{path[sid]}" fill="{class_color(values[sid], reach, center) if sid in values else "#b9b8b0"}"/>'
        for sid in path
    )
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
        f'<rect width="{W}" height="{H}" fill="{PAPER}"/>'
        f'<g stroke="{EDGE}" stroke-width="1.4" stroke-linejoin="round">{body}</g>{label_svg()}</svg>'
    )
    (FIG / f"{d.lower()}.svg").write_text(svg)
print("wrote", len(data) - 2, "maps")
