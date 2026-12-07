import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Courier, Order, OrderDetails } from '../api/types';
import { mdl, orderKindLabel, statusLabel, vehicleColor } from '../lib/labels';
import { StatusPill } from './OrderList';
import { PatternTag } from '../patterns/PatternTag';

interface OrderDetailProps {
  order: Order;
  courier: Courier | undefined;
  onCancel: (orderId: string) => Promise<boolean>;
  onClose: () => void;
}

interface Step {
  label: string;
  minute: number | null;
  done: boolean;
}

function lifecycle(order: Order): Step[] {
  const reached = (min: number | null) => min !== null;
  const inTransit = order.status === 'IN_TRANSIT' || order.status === 'DELIVERED';
  return [
    { label: 'Created', minute: order.createdAt, done: true },
    { label: 'Assigned', minute: order.assignedAt, done: reached(order.assignedAt) },
    { label: 'Picked up', minute: order.pickedUpAt, done: reached(order.pickedUpAt) },
    { label: 'In transit', minute: inTransit ? order.pickedUpAt : null, done: inTransit },
    { label: 'Delivered', minute: order.deliveredAt, done: reached(order.deliveredAt) },
  ];
}

/**
 * One order: its lifecycle, its price as calculated by order-service and, while order-service
 * allows it, a cancel button.
 */
export function OrderDetail({ order, courier, onCancel, onClose }: OrderDetailProps) {
  const [details, setDetails] = useState<OrderDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    setError(null);
    api
      .orderDetails(order.externalId)
      .then((d) => !ignore && setDetails(d))
      .catch((e: Error) => !ignore && setError(e.message));
    return () => {
      ignore = true;
    };
    // Reload when the status changes: price is fixed, but "can cancel" and lateness change.
  }, [order.externalId, order.status]);

  useEffect(() => setNotice(null), [order.id]);

  const handleCancel = async () => {
    setCancelling(true);
    const accepted = await onCancel(order.id);
    setCancelling(false);
    setNotice(accepted ? 'Order cancelled.' : 'Order-service refused: this order can no longer be cancelled.');
  };

  const steps = lifecycle(order);
  const cancelled = order.status === 'CANCELLED';
  const priceLines = details?.priceBreakdown ? details.priceBreakdown.split('; ') : [];

  return (
    <section className="order-detail" aria-label={`Order ${order.id}`}>
      <header className="order-detail__header">
        <div>
          <h3>
            Order {order.id}
            <StatusPill status={order.status} />
          </h3>
          <p className="muted">
            {orderKindLabel[order.type]}, {order.weightKg} kg
            {order.express && ', express'}
            {order.insured && ', insured'}
            {courier && (
              <>
                {' · courier '}
                <span className="vehicle-dot" style={{ background: vehicleColor[courier.vehicle] }} aria-hidden />
                {courier.id} {courier.name}
              </>
            )}
          </p>
        </div>
        <button className="btn btn--icon" onClick={onClose} aria-label="Close order details">
          ×
        </button>
      </header>

      <PatternTag id="state" />
      <ol className={`lifecycle${cancelled ? ' lifecycle--cancelled' : ''}`}>
        {steps.map((s) => (
          <li key={s.label} className={s.done ? 'is-done' : ''}>
            <span className="lifecycle__dot" aria-hidden />
            <span className="lifecycle__label">{s.label}</span>
            <span className="lifecycle__minute">{s.done && s.minute !== null ? `min ${s.minute}` : ''}</span>
          </li>
        ))}
        {cancelled && (
          <li className="is-done lifecycle__cancel">
            <span className="lifecycle__dot" aria-hidden />
            <span className="lifecycle__label">{statusLabel.CANCELLED}</span>
            <span className="lifecycle__minute" />
          </li>
        )}
      </ol>

      <div className="order-detail__grid">
        <div>
          <h4>
            Customer price <PatternTag id="decorator" />
          </h4>
          {error && <p className="error-text">{error}</p>}
          {!details && !error && <p className="muted">Loading from order-service…</p>}
          {details && (
            <>
              <ul className="price-lines">
                {priceLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p className="price-total">{mdl(details.customerPriceMdl)}</p>
            </>
          )}
        </div>
        <div>
          <h4>Delivery</h4>
          <dl className="facts">
            <dt>Time limit</dt>
            <dd>{details ? `${details.maxDeliveryMinutes} min` : '–'}</dd>
            <dt>Took</dt>
            <dd>
              {order.deliveredAt !== null ? `${order.deliveredAt - order.createdAt} min` : '–'}
              {details?.late && <span className="tag tag--late">Late</span>}
            </dd>
            <dt>Courier cost</dt>
            <dd>{order.status === 'DELIVERED' ? mdl(order.costMdl) : '–'}</dd>
          </dl>
        </div>
      </div>

      {(details?.canCancel || notice) && (
        <footer className="order-detail__footer">
          {details?.canCancel && (
            <button className="btn btn--danger" disabled={cancelling} onClick={handleCancel}>
              {cancelling ? 'Cancelling…' : 'Cancel order'}
            </button>
          )}
          {notice && <p className="muted">{notice}</p>}
        </footer>
      )}
    </section>
  );
}
