import { sparkline as t } from "./copy";
interface Props {
  years: number[];
  values: (number | null)[];
  year: number;
  mean?: number[];
}
/** One area's score across years, with the national mean as a faint comparison line. */
export default function Sparkline({ years, values, year, mean }: Props) {
  const W = 240,
    H = 44,
    all = [...values, ...(mean ?? [])].filter((v): v is number => v != null),
    mid = (Math.min(...all, 3) + Math.max(...all, 3)) / 2,
    half = Math.max((Math.max(...all, 3) - Math.min(...all, 3)) / 2, 0.5),
    lo = mid - half,
    span = half * 2,
    x = (i: number) => 6 + (i * (W - 12)) / Math.max(1, years.length - 1),
    y = (v: number) => H - 6 - ((v - lo) / span) * (H - 12),
    line = (arr: (number | null)[]) =>
      arr
        .map((v, i) => (v == null ? null : `${x(i)},${y(v)}`))
        .filter(Boolean)
        .join(" ");
  const i = years.indexOf(year),
    present = values.map((v, k) => (v == null ? -1 : k)).filter((k) => k >= 0),
    firstIdx = present.length ? present[0] : 0,
    lastIdx = present.length ? present[present.length - 1] : years.length - 1;
  return (
    <figure className="sparkline">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={t.ariaLabel(years.map((yr, k) => `${yr} ${values[k] == null ? t.noData : values[k]!.toFixed(2)}`).join(", "))}
      >
        <line x1="0" x2={W} y1={y(3)} y2={y(3)} className="spark-neutral" />
        {mean && <polyline points={line(mean)} className="spark-mean" />}
        <polyline points={line(values)} className="spark-line" />
        {values[i] != null && <circle cx={x(i)} cy={y(values[i]!)} r="3.5" />}
      </svg>
      <figcaption>
        <span>
          {years[firstIdx]} · {values[firstIdx]?.toFixed(2) ?? "—"}
        </span>
        <span className="spark-key">
          <i className="solid" /> {t.area} <i className="dashed" /> {t.nationalMean}
        </span>
        <span>
          {years[lastIdx]} · {values[lastIdx]?.toFixed(2) ?? "—"}
        </span>
      </figcaption>
    </figure>
  );
}
