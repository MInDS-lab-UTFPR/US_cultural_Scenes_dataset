import { useEffect, useRef, useState } from "react";
import { timeline as t } from "./copy";
interface Props {
  years: number[];
  year: number;
  onChange: (year: number) => void;
  onPrefetch: (year: number) => void;
  /** True while the selected year's data is still loading; playback waits for it. */
  busy?: boolean;
}
const STEP_MS = 1400;
export default function YearTimeline({
  years,
  year,
  onChange,
  onPrefetch,
  busy = false,
}: Props) {
  const host = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(false);
  const index = years.indexOf(year);
  const move = (delta: number) =>
    onChange(years[Math.max(0, Math.min(years.length - 1, index + delta))]);
  const choose = (y: number) => {
    setPlaying(false);
    onChange(y);
  };
  useEffect(() => {
    let accumulated = 0;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      accumulated +=
        (event.deltaX || event.deltaY) *
        (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 250 : 1);
      if (Math.abs(accumulated) >= 40) {
        setPlaying(false);
        onChange(
          years[
            Math.max(
              0,
              Math.min(years.length - 1, index + Math.sign(accumulated)),
            )
          ],
        );
        accumulated = 0;
      }
    };
    const element = host.current!;
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [index, years, onChange]);
  // Playback advances one year at a time, waiting for each year's data, and stops on the last.
  useEffect(() => {
    if (!playing || busy) return;
    if (index >= years.length - 1) {
      setPlaying(false);
      return;
    }
    onPrefetch(years[index + 1]);
    const timer = setTimeout(() => onChange(years[index + 1]), STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, busy, index, years, onChange, onPrefetch]);
  return (
    <aside ref={host} className="years timeline" aria-label={t.ariaLabel}>
      <span className="year-label">{t.yearLabel}</span>
      <button
        className="timeline-play"
        aria-label={playing ? t.pause : t.play}
        aria-pressed={playing}
        onClick={() => {
          if (!playing && index >= years.length - 1) onChange(years[0]);
          setPlaying(!playing);
        }}
      >
        <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
      </button>
      <button
        className="timeline-arrow timeline-prev"
        aria-label={t.previous}
        disabled={index <= 0}
        onClick={() => {
          setPlaying(false);
          move(-1);
        }}
      >
        ‹
      </button>
      <div className="timeline-steps">
        <div className="timeline-rule" aria-hidden="true">
          {years.map((y) => (
            <i key={y} className={y <= year ? "passed" : ""} />
          ))}
        </div>
        <input
          className="timeline-range"
          type="range"
          min={0}
          max={years.length - 1}
          step={1}
          value={index}
          aria-label={t.rulerLabel}
          aria-valuetext={String(year)}
          onChange={(e) => choose(years[Number(e.target.value)])}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              setPlaying(false);
              move(e.key === "ArrowUp" ? -1 : 1);
            } else if (e.key === "Home" || e.key === "End") {
              e.preventDefault();
              choose(years[e.key === "Home" ? 0 : years.length - 1]);
            }
          }}
        />
        {years.map((y) => (
          <button
            key={y}
            className={`timeline-year ${year === y ? "active" : ""}`}
            aria-pressed={year === y}
            onClick={() => choose(y)}
            onPointerEnter={() => onPrefetch(y)}
            onFocus={() => onPrefetch(y)}
          >
            {y}
          </button>
        ))}
      </div>
      <button
        className="timeline-arrow timeline-next"
        aria-label={t.next}
        disabled={index >= years.length - 1}
        onClick={() => {
          setPlaying(false);
          move(1);
        }}
      >
        ›
      </button>
      <span className="timeline-hint">{t.hint}</span>
    </aside>
  );
}
