import type { Courier, Order } from '../api/types';
import { mdl, orderKindLabel, statusLabel, vehicleLabel } from '../lib/labels';
import { deliveryLimit } from '../lib/streets';
import { VehicleGlyph } from './map/Glyphs';

interface CourierDetailProps {
  courier: Courier;
  orders: Order[];
  onSelectOrder: (orderId: string) => void;
  onClose: () => void;
}

/** One courier: what they are doing now and every order they handled in this run. */
export function CourierDetail({ courier, orders, onSelectOrder, onClose }: CourierDetailProps) {
  const handled = orders.filter((o) => o.courierId === courier.id);
  const delivered = handled.filter((o) => o.status === 'DELIVERED');
  const earned = delivered.reduce((sum, o) => sum + o.costMdl, 0);
  const late = delivered.filter((o) => (o.deliveredAt ?? 0) - o.createdAt > deliveryLimit[o.type]).length;
  const current = orders.find((o) => o.id === courier.currentOrderId);

  return (
    <section className="order-detail" aria-label={`Courier ${courier.id}`}>
      <header className="order-detail__header">
        <div className="courier-head">
          <svg viewBox="-0.55 -0.55 1.1 1.1" width="40" height="40" aria-hidden>
            <VehicleGlyph vehicle={courier.vehicle} />
          </svg>
          <div>
            <h3>
              {courier.id} {courier.name}
            </h3>
            <p className="muted">
              {vehicleLabel[courier.vehicle]} ·{' '}
              {current
                ? `${current.status === 'ASSIGNED' ? 'going to pick up' : 'delivering'} order ${current.id}`
                : 'available'}
            </p>
          </div>
        </div>
        <button className="btn btn--icon" onClick={onClose} aria-label="Close courier details">
          ×
        </button>
      </header>

      <dl className="courier-stats">
        <div>
          <dt>Delivered</dt>
          <dd>{delivered.length}</dd>
        </div>
        <div>
          <dt>Late</dt>
          <dd>{late}</dd>
        </div>
        <div>
          <dt>Distance</dt>
          <dd>{courier.totalKm.toFixed(1)} km</dd>
        </div>
        <div>
          <dt>Paid to courier</dt>
          <dd>{mdl(earned)}</dd>
        </div>
      </dl>

      {handled.length > 0 ? (
        <ul className="courier-orders">
          {handled.map((o) => (
            <li key={o.id}>
              <button type="button" onClick={() => onSelectOrder(o.id)}>
                <span className="strong">{o.id}</span>
                <span className="muted">
                  {orderKindLabel[o.type]}, {o.weightKg} kg
                </span>
                <span>{o.deliveredAt !== null ? `${o.deliveredAt - o.createdAt} min` : statusLabel[o.status]}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No orders yet.</p>
      )}
    </section>
  );
}
