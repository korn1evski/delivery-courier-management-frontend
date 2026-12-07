import type { RunSnapshot } from '../../api/types';
import { strategyColor, strategyLabel } from '../../lib/labels';

const W = 960;
const H = 300;
const M = { top: 16, right: 150, bottom: 40, left: 44 };

/** Cumulative deliveries over virtual time, one line per strategy, labelled at the line end. */
export function DeliveryTimeline({ runs }: { runs: RunSnapshot[] }) {
  const series = runs.map((run) => {
    const times = run.orders
      .map((o) => o.deliveredAt)
      .filter((t): t is number => t !== null)
      .sort((a, b) => a - b);
    return { run, times };
  });
  const total = Math.max(1, ...runs.map((r) => r.summary.totalOrders));
  const lastMinute = Math.max(10, ...series.flatMap((s) => s.times)) + 5;
  const maxX = Math.ceil(lastMinute / 30) * 30;

  const x = (minute: number) => M.left + (minute / maxX) * (W - M.left - M.right);
  const y = (count: number) => H - M.bottom - (count / total) * (H - M.top - M.bottom);

  const xTicks = Array.from({ length: maxX / 30 + 1 }, (_, i) => i * 30);
  const yStep = total <= 10 ? 2 : total <= 40 ? 5 : 10;
  const yTicks = Array.from({ length: Math.floor(total / yStep) + 1 }, (_, i) => i * yStep);

  // Spread end labels so they do not overlap.
  const ends = series
    .map((s) => ({ strategy: s.run.summary.strategy, y: y(s.times.length), count: s.times.length, last: s.times.at(-1) ?? 0 }))
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) {
    if (ends[i].y - ends[i - 1].y < 16) ends[i].y = ends[i - 1].y + 16;
  }

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Deliveries completed over time by strategy">
      {yTicks.map((t) => (
        <g key={`y${t}`}>
          <line x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} className="chart__grid" />
          <text x={M.left - 8} y={y(t)} className="chart__label chart__label--y">
            {t}
          </text>
        </g>
      ))}
      {xTicks.map((t) => (
        <text key={`x${t}`} x={x(t)} y={H - M.bottom + 20} className="chart__label chart__label--x">
          {t}
        </text>
      ))}
      <text x={W - M.right} y={H - 4} className="chart__axis-title">
        virtual minute
      </text>

      {series.map(({ run, times }) => {
        let d = `M ${x(0)} ${y(0)}`;
        times.forEach((t, i) => {
          d += ` H ${x(t)} V ${y(i + 1)}`;
        });
        return (
          <path
            key={run.id}
            d={d}
            className="chart__line"
            stroke={strategyColor[run.summary.strategy]}
          />
        );
      })}

      {ends.map((e) => (
        <g key={e.strategy}>
          <circle cx={x(e.last)} cy={y(e.count)} r={3.5} fill={strategyColor[e.strategy]} />
          <text x={W - M.right + 10} y={e.y} className="chart__end-label" fill={strategyColor[e.strategy]}>
            {strategyLabel[e.strategy]}
          </text>
        </g>
      ))}
    </svg>
  );
}
