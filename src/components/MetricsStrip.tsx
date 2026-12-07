import type { Order, RunSummary } from '../api/types';
import { mdl } from '../lib/labels';
import { deliveryLimit } from '../lib/streets';

/** Live score of the current run. */
export function MetricsStrip({ summary, orders }: { summary: RunSummary; orders: Order[] }) {
  const deliveredShare = summary.totalOrders === 0 ? 0 : (summary.delivered / summary.totalOrders) * 100;
  const delivered = orders.filter((o) => o.status === 'DELIVERED' && o.deliveredAt !== null);
  const late = delivered.filter((o) => o.deliveredAt! - o.createdAt > deliveryLimit[o.type]).length;
  const onTime = delivered.length === 0 ? null : Math.round(((delivered.length - late) / delivered.length) * 100);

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
        <span className="metric__note">
          {summary.inProgress} in progress{summary.cancelled > 0 ? `, ${summary.cancelled} cancelled` : ''}
        </span>
      </div>
      <div className={`metric${late > 0 ? ' metric--warn' : ''}`}>
        <dt>On time</dt>
        <dd>
          <span className="metric__value">{onTime === null ? '–' : `${onTime}%`}</span>
        </dd>
        <span className="metric__note">{late === 0 ? 'No late deliveries' : `${late} late`}</span>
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
    </dl>
  );
}
