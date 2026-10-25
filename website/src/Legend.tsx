import { histogram, classIndex, CLASS_COUNT } from "./stats";
interface Props {
  name: string;
  sorted: number[];
  breaks: number[];
  colors: string[];
  score: number | null;
}
const W = 300,
  H = 46;
/** Distribution of the national scores, colored by quantile class, above the class key. */
export default function Legend({ name, sorted, breaks, colors, score }: Props) {
  const { min, max, counts } = histogram(sorted),
    top = Math.max(1, ...counts),
    bw = W / (counts.length || 1),
    xOf = (v: number) => ((Math.min(max, Math.max(min, v)) - min) / (max - min || 1)) * W,
    cls = score == null ? -1 : classIndex(score, breaks),
    seg = W / CLASS_COUNT,
    markX =
      score == null || cls < 0
        ? null
        : (() => {
            const lo = cls === 0 ? min : breaks[cls - 1],
              hi = cls === CLASS_COUNT - 1 ? max : breaks[cls],
              t = hi > lo ? Math.min(1, Math.max(0, (score - lo) / (hi - lo))) : 0.5;
            return (cls + t) * seg;
          })();
  const fmt = (v: number) => v.toFixed(2);
  return (
    <section className="legend" aria-label="Score color legend">
      <div className="legend-heading">
        <strong>{name}</strong>
        <span>SCENE SCORE · 7 QUANTILE CLASSES</span>
      </div>
      <svg
        className="legend-hist"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`Distribution of ${name} scores across U.S. areas, from ${fmt(min)} to ${fmt(max)}`}
      >
        {counts.map((c, i) => (
          <rect
            key={i}
            x={i * bw + 0.5}
            y={H - 2 - (c / top) * (H - 4)}
            width={bw - 1}
            height={(c / top) * (H - 4)}
            fill={colors[classIndex(min + ((i + 0.5) / counts.length) * (max - min), breaks)]}
          />
        ))}
        <line x1="0" x2={W} y1={H - 1} y2={H - 1} stroke="currentColor" strokeWidth="1" />
        {3 >= min && 3 <= max && (
          <line
            className="legend-neutral"
            x1={xOf(3)}
            x2={xOf(3)}
            y1="0"
            y2={H}
            strokeDasharray="2 2"
          />
        )}
        {score != null && (
          <line
            className="gradient-mark-line"
            x1={xOf(score)}
            x2={xOf(score)}
            y1="0"
            y2={H}
            strokeWidth="2"
          />
        )}
      </svg>
      <div className="legend-classes" aria-hidden="true">
        {colors.map((c, i) => (
          <i key={i} style={{ background: c }} />
        ))}
        {markX != null && <b className="gradient-mark" style={{ left: `${(markX / W) * 100}%` }} />}
      </div>
      <div className="legend-ticks" aria-hidden="true">
        {breaks.map((b, i) => (
          <span key={i} style={{ left: `${((i + 1) * 100) / CLASS_COUNT}%` }}>
            {fmt(b)}
          </span>
        ))}
      </div>
      <div className="legend-captions">
        <span>Lower expression</span>
        <span>3 = neutral (dashed)</span>
        <span>Higher expression</span>
      </div>
      <p>
        <i /> No data <i className="hatched" /> Fewer than 10 venues
      </p>
    </section>
  );
}
