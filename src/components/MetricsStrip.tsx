import type { RunSummary } from '../api/types';
import { mdl } from '../lib/labels';

/** Live metrics of the current run in one strip. */
export function MetricsStrip({ summary }: { summary: RunSummary }) {
  const deliveredShare = summary.totalOrders === 0 ? 0 : (summary.delivered / summary.totalOrders) * 100;
  return (
    <dl className="metrics">
      <div className="metric metric--lead">
        <dt>Delivered</dt>
        <dd>
          <span className="metric__value">{summary.delivered}</span>
          <span className="metric__unit">/ {summary.totalOrders}</span>
        </dd>
        <div className="metric__bar" aria-hidden>
          <span style={{ width: `${deliveredShare}%` }} />
        </div>
      </div>
      <div className="metric">
        <dt>Average delivery</dt>
        <dd>
          <span className="metric__value">{summary.delivered === 0 ? '–' : summary.averageDeliveryMinutes}</span>
          <span className="metric__unit">min</span>
        </dd>
      </div>
      <div className="metric">
        <dt>Courier cost</dt>
        <dd>
          <span className="metric__value">{mdl(summary.totalCostMdl).replace(' MDL', '')}</span>
          <span className="metric__unit">MDL</span>
        </dd>
      </div>
      <div className="metric">
        <dt>In progress</dt>
        <dd>
          <span className="metric__value">{summary.inProgress}</span>
          {summary.cancelled > 0 && <span className="metric__unit">{summary.cancelled} cancelled</span>}
        </dd>
      </div>
    </dl>
  );
}
