import type { RunSnapshot } from '../../api/types';
import { strategyColor, strategyLabel, vehicleLabel } from '../../lib/labels';

const W = 960;
const H = 260;
const M = { top: 16, right: 12, bottom: 44, left: 36 };

/** Deliveries per courier, grouped by courier, one bar per strategy. */
export function WorkloadChart({ runs }: { runs: RunSnapshot[] }) {
  if (runs.length === 0) return null;
  const couriers = runs[0].couriers;
  const max = Math.max(1, ...runs.flatMap((r) => r.couriers.map((c) => c.completedDeliveries)));
  const groupWidth = (W - M.left - M.right) / couriers.length;
  const barWidth = Math.min(26, (groupWidth * 0.7) / runs.length);
  const y = (v: number) => H - M.bottom - (v / max) * (H - M.top - M.bottom);
  const ticks = Array.from({ length: max + 1 }, (_, i) => i).filter((t) => max <= 8 || t % 2 === 0);

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Deliveries per courier by strategy">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} className="chart__grid" />
          <text x={M.left - 8} y={y(t)} className="chart__label chart__label--y">
            {t}
          </text>
        </g>
      ))}
      {couriers.map((courier, i) => {
        const groupX = M.left + i * groupWidth + groupWidth / 2;
        const start = groupX - (barWidth * runs.length) / 2;
        return (
          <g key={courier.id}>
            {runs.map((run, j) => {
              const value = run.couriers.find((c) => c.id === courier.id)?.completedDeliveries ?? 0;
              return (
                <rect
                  key={run.id}
                  x={start + j * barWidth + 1}
                  y={y(value)}
                  width={barWidth - 2}
                  height={Math.max(0, H - M.bottom - y(value))}
                  rx={2}
                  fill={strategyColor[run.summary.strategy]}
                >
                  <title>{`${courier.id} with ${strategyLabel[run.summary.strategy]}: ${value} deliveries`}</title>
                </rect>
              );
            })}
            <text x={groupX} y={H - M.bottom + 18} className="chart__label chart__label--x chart__label--strong">
              {courier.id}
            </text>
            <text x={groupX} y={H - M.bottom + 33} className="chart__label chart__label--x">
              {vehicleLabel[courier.vehicle]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
