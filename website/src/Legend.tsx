import {
  histogram,
  classIndex,
  CLASS_COUNT,
  ABSOLUTE_RANGE,
  meanAndSd,
  Z_BREAKS,
} from "./stats";
interface Props {
  name: string;
  sorted: number[];
  breaks: number[];
  colors: string[];
  score: number | null;
  note?: string;
  scope?: string;
  absolute?: boolean;
  lowLabel?: string;
  highLabel?: string;
  onMode?: (absolute: boolean) => void;
}
const W = 300,
  H = 46;
/** Distribution of scores with the active classification above the class key. */
export default function Legend({ name, sorted, breaks, colors, score, note, scope, absolute = false, lowLabel, highLabel, onMode }: Props) {
  const { min, max, counts } = histogram(sorted, 36, absolute ? ABSOLUTE_RANGE : undefined),
    stats = meanAndSd(sorted),
    top = Math.max(1, ...counts),
    bw = W / (counts.length || 1),
    seg = W / CLASS_COUNT,
    cls = score == null ? -1 : classIndex(score, breaks),
    markX =
      score == null || cls < 0
        ? null
        : (() => {
            const lo = cls === 0 ? min : breaks[cls - 1],
              hi = cls === CLASS_COUNT - 1 ? max : breaks[cls],
              t = hi > lo ? Math.min(1, Math.max(0, (score - lo) / (hi - lo))) : 0.5;
            return (cls + t) * seg;
          })(),
    xOf = (v: number) => ((Math.min(max, Math.max(min, v)) - min) / (max - min || 1)) * W;
  const fmt = (v: number) => v.toFixed(2);
  return (
    <section className="legend" aria-label="Score color legend">
      <div className="legend-heading">
        <strong>{name}</strong>
        <span>SCENE SCORE · {absolute ? "FIXED 2–4 SCALE" : "COMPARED WITH OTHER AREAS"}</span>
      </div>
      {onMode && (
        <div className="legend-mode" role="group" aria-label="Color scale">
          <button aria-pressed={!absolute} onClick={() => onMode(false)}>
            Relative
          </button>
          <button aria-pressed={absolute} onClick={() => onMode(true)}>
            Absolute
          </button>
        </div>
      )}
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
            className="legend-bar" fill={colors[classIndex(min + ((i + 0.5) / counts.length) * (max - min), breaks)]}
          />
        ))}
        {breaks.map((b, i) => (
          <line
            key={i}
            className="legend-break"
            x1={xOf(b)}
            x2={xOf(b)}
            y1="0"
            y2={H}
          />
        ))}
        <line x1="0" x2={W} y1={H - 1} y2={H - 1} stroke="currentColor" strokeWidth="1" />
      </svg>
      <div className="legend-classes" aria-hidden="true">
        {colors.map((c, i) => (
          <i key={i} style={{ background: c }} />
        ))}
        {markX != null && (
          <b className="gradient-mark" style={{ left: `${(markX / W) * 100}%` }} />
        )}
      </div>
      <div className="legend-ticks" aria-hidden="true">
        {breaks.map((b, i) => (
          <span key={i} style={{ left: `${(xOf(b) / W) * 100}%` }}>
            {absolute
              ? fmt(b)
              : `${Z_BREAKS[i] > 0 ? "+" : ""}${Z_BREAKS[i].toFixed(1)}σ`}
          </span>
        ))}
      </div>
      <div className="legend-captions">
        <span>{absolute ? (lowLabel ?? "Lower") : "Lower than other areas"}</span>
        <span>{absolute ? "Neutral 3" : `Mean ${stats.mean.toFixed(2)}`}</span>
        <span>{absolute ? (highLabel ?? "Higher") : "Higher than other areas"}</span>
      </div>
      <p className="legend-note">
        {absolute
          ? "Scores run from 1 to 5 and most areas lie close to the neutral 3. Seven equal-width classes from 2 to 4: pale means near neutral."
          : `Compared with the other areas shown: bands mark 0.5, 1 and 2 standard deviations (SD ${stats.sd.toFixed(2)}) from their average (${stats.mean.toFixed(2)}).`}
        {scope ? ` ${scope}.` : ""}
        {note ? ` ${note}` : ""}
      </p>
      <p>
        <i /> No data <i className="hatched" /> Fewer than 10 venues
      </p>
    </section>
  );
}
