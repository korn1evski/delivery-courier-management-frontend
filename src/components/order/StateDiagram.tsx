import type { Order, OrderStatus } from '../../api/types';
const label: Record<OrderStatus, string> = {
  CREATED: 'Created',
  ASSIGNED: 'Assigned',
  PICKED_UP: 'Picked up',
  IN_TRANSIT: 'In transit',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

const main: OrderStatus[] = ['CREATED', 'ASSIGNED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'];
const W = 560;
const H = 168;
const boxW = 92;
const boxH = 34;
const gapX = (W - boxW * main.length) / (main.length - 1);
const x = (i: number) => i * (boxW + gapX);
const rowY = 18;
const cancelX = x(1) - (boxW + gapX) / 2;
const cancelY = 116;

/** Order lifecycle as a state diagram: where the order is now and which moves are allowed. */
export function StateDiagram({ order }: { order: Order }) {
  const reached = (s: OrderStatus) => {
    if (order.status === 'CANCELLED') return s === 'CREATED' || (s === 'ASSIGNED' && order.assignedAt !== null);
    return main.indexOf(s) <= main.indexOf(order.status);
  };
  const minuteOf: Partial<Record<OrderStatus, number | null>> = {
    CREATED: order.createdAt,
    ASSIGNED: order.assignedAt,
    PICKED_UP: order.pickedUpAt,
    IN_TRANSIT: order.pickedUpAt,
    DELIVERED: order.deliveredAt,
  };
  const canCancel = order.status === 'CREATED' || order.status === 'ASSIGNED';

  return (
    <figure className="state-diagram">
      <svg viewBox={`-4 0 ${W + 8} ${H}`} role="img" aria-label={`Order is ${label[order.status]}`}>
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" className="state-arrowhead" />
          </marker>
        </defs>

        {main.slice(0, -1).map((s, i) => (
          <line
            key={`t-${s}`}
            x1={x(i) + boxW}
            y1={rowY + boxH / 2}
            x2={x(i + 1) - 3}
            y2={rowY + boxH / 2}
            className={`state-edge${reached(main[i + 1]) ? ' is-taken' : ''}`}
            markerEnd="url(#arrow)"
          />
        ))}

        {/* Cancel is allowed from Created and Assigned only */}
        {(['CREATED', 'ASSIGNED'] as OrderStatus[]).map((s, i) => (
          <path
            key={`c-${s}`}
            d={`M ${x(i) + boxW / 2} ${rowY + boxH} L ${x(i) + boxW / 2} ${cancelY - 18} L ${cancelX + boxW / 2 + (i === 0 ? -16 : 16)} ${cancelY - 18} L ${cancelX + boxW / 2 + (i === 0 ? -16 : 16)} ${cancelY - 2}`}
            className={`state-edge state-edge--cancel${order.status === 'CANCELLED' ? ' is-taken' : ''}`}
            markerEnd="url(#arrow)"
          />
        ))}
        {(['PICKED_UP', 'IN_TRANSIT'] as OrderStatus[]).map((s) => {
          const i = main.indexOf(s);
          const cx = x(i) + boxW / 2;
          return (
            <g key={`n-${s}`} className="state-forbidden">
              <line x1={cx} y1={rowY + boxH} x2={cx} y2={rowY + boxH + 30} />
              <path d={`M ${cx - 6} ${rowY + boxH + 32} L ${cx + 6} ${rowY + boxH + 44} M ${cx + 6} ${rowY + boxH + 32} L ${cx - 6} ${rowY + boxH + 44}`} />
            </g>
          );
        })}
        <text x={x(2) + boxW / 2} y={cancelY + 26} className="state-note">
          no cancelling after pickup
        </text>

        {main.map((s, i) => (
          <g key={s} transform={`translate(${x(i)} ${rowY})`} className={`state-node${reached(s) ? ' is-reached' : ''}${order.status === s ? ' is-current' : ''}`}>
            <rect width={boxW} height={boxH} rx={8} />
            <text x={boxW / 2} y={boxH / 2 + 5}>
              {label[s]}
            </text>
            {reached(s) && minuteOf[s] !== null && minuteOf[s] !== undefined && (
              <text x={boxW / 2} y={boxH + 15} className="state-minute">
                min {minuteOf[s]}
              </text>
            )}
          </g>
        ))}
        <g transform={`translate(${cancelX} ${cancelY})`} className={`state-node state-node--cancel${order.status === 'CANCELLED' ? ' is-current is-reached' : ''}`}>
          <rect width={boxW} height={boxH} rx={8} />
          <text x={boxW / 2} y={boxH / 2 + 5}>
            {label.CANCELLED}
          </text>
        </g>
      </svg>
      <figcaption className="muted">
        Each box is a state object in order-service. {canCancel ? 'Right now this order can still be cancelled.' : order.status === 'CANCELLED' ? 'This order was cancelled.' : 'This order can no longer be cancelled.'}
      </figcaption>
    </figure>
  );
}
