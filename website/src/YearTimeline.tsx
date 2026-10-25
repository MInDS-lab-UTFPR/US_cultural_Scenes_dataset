import { useEffect, useRef } from "react";
interface Props {
  years: number[];
  year: number;
  onChange: (year: number) => void;
  onPrefetch: (year: number) => void;
  /** National mean score per year (same order as `years`), drawn above the years. */
  mean?: number[];
  meanLabel?: string;
}
export default function YearTimeline({
  years,
  year,
  onChange,
  onPrefetch,
  mean,
  meanLabel,
}: Props) {
  const host = useRef<HTMLElement>(null);
  const index = years.indexOf(year);
  const move = (delta: number) =>
    onChange(years[Math.max(0, Math.min(years.length - 1, index + delta))]);
  useEffect(() => {
    let accumulated = 0;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      accumulated +=
        event.deltaY *
        (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 250 : 1);
      if (Math.abs(accumulated) >= 40) {
        const next =
          years[
            Math.max(
              0,
              Math.min(years.length - 1, index + Math.sign(accumulated)),
            )
          ];
        onChange(next);
        accumulated = 0;
      }
    };
    const element = host.current!;
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [index, years, onChange]);
  return (
    <aside ref={host} className="years timeline" aria-label="Reference year">
      <span className="year-label">YEAR</span>
      {mean && mean.length === years.length && (
        <span className="timeline-mean-label" aria-hidden="true">
          {meanLabel ?? "National mean"}
        </span>
      )}
      {mean && mean.length === years.length && (
        <svg
          className="timeline-mean"
          viewBox={`0 0 ${years.length * 100} 40`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`${meanLabel ?? "National mean"} by year: ${mean.map((v, i) => `${years[i]} ${v.toFixed(2)}`).join(", ")}`}
        >
          {(() => {
            const mid = (Math.min(...mean) + Math.max(...mean)) / 2,
              half = Math.max((Math.max(...mean) - Math.min(...mean)) / 2, 0.25),
              lo = mid - half,
              span = half * 2,
              pts = mean.map(
                (v, i) =>
                  [i * 100 + 50, 34 - ((v - lo) / span) * 28] as const,
              );
            return (
              <>
                <polyline
                  points={pts.map((q) => q.join(",")).join(" ")}
                  vectorEffect="non-scaling-stroke"
                />
                {pts.map(([x, yy], i) => (
                  <circle
                    key={i}
                    cx={x}
                    cy={yy}
                    r={i === index ? 5 : 3}
                    className={i === index ? "now" : ""}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </>
            );
          })()}
        </svg>
      )}
      <button
        className="timeline-arrow"
        aria-label="Previous year"
        disabled={index <= 0}
        onClick={() => move(-1)}
      >
        ‹
      </button>
      <div className="timeline-steps">
        <input
          className="timeline-range"
          type="range"
          min={0}
          max={years.length - 1}
          step={1}
          value={index}
          aria-label="Year timeline"
          aria-valuetext={String(year)}
          onChange={(e) => onChange(years[Number(e.target.value)])}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              move(e.key === "ArrowUp" ? -1 : 1);
            } else if (e.key === "Home" || e.key === "End") {
              e.preventDefault();
              onChange(years[e.key === "Home" ? 0 : years.length - 1]);
            }
          }}
        />
        {years.map((y) => (
          <button
            key={y}
            className={`timeline-year ${year === y ? "active" : ""}`}
            aria-pressed={year === y}
            onClick={() => onChange(y)}
            onPointerEnter={() => onPrefetch(y)}
            onFocus={() => onPrefetch(y)}
          >
            {y}
          </button>
        ))}
      </div>
      <button
        className="timeline-arrow"
        aria-label="Next year"
        disabled={index >= years.length - 1}
        onClick={() => move(1)}
      >
        ›
      </button>
      <span className="timeline-hint">Drag or scroll</span>
    </aside>
  );
}
