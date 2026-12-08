import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Courier, Order, OrderDetails } from '../api/types';
import { mdl, orderKindLabel, vehicleColor } from '../lib/labels';
import { PatternTag } from '../patterns/PatternTag';
import { DispatchExplain } from './order/DispatchExplain';
import { ObserverEvents } from './order/ObserverEvents';
import { PriceLayers } from './order/PriceLayers';
import { StateDiagram } from './order/StateDiagram';
import { StatusPill } from './OrderList';

type Tab = 'lifecycle' | 'dispatch' | 'price' | 'events';

interface OrderDetailProps {
  order: Order;
  courier: Courier | undefined;
  couriers: Courier[];
  onCancel: (orderId: string) => Promise<boolean>;
  onClose: () => void;
  /** Tab to open first (used by "Show me"). */
  initialTab?: Tab;
}

/**
 * One order, with a tab per design pattern at work: its lifecycle (State), why its courier was
 * chosen (Chain of Responsibility + Strategy), its price (Decorator) and its events (Observer).
 */
export function OrderDetail({ order, courier, couriers, onCancel, onClose, initialTab }: OrderDetailProps) {
  const [details, setDetails] = useState<OrderDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>(initialTab ?? 'lifecycle');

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

  const tabs: { id: Tab; label: string }[] = [
    { id: 'lifecycle', label: 'Lifecycle' },
    { id: 'dispatch', label: 'Why this courier' },
    { id: 'price', label: 'Price' },
    { id: 'events', label: 'Events' },
  ];

  return (
    <section className="order-detail" aria-label={`Order ${order.id}`}>
      <header className="order-detail__header">
        <div>
          <h3>
            Order {order.id}
            <StatusPill status={order.status} />
          </h3>
          <p className="muted">
            {orderKindLabel[order.type]}, {order.weightKg} kg{order.express && ', express'}
            {order.insured && ', insured'}.{' '}
            {courier && (
              <>
                Courier <span className="vehicle-dot" style={{ background: vehicleColor[courier.vehicle] }} aria-hidden />
                {courier.id} {courier.name}.{' '}
              </>
            )}
            {details && `Must arrive within ${details.maxDeliveryMinutes} min`}
            {details && order.deliveredAt !== null && `, took ${order.deliveredAt - order.createdAt} min`}
            {details && '.'}
            {details?.late && <span className="tag tag--late">Late</span>}
          </p>
        </div>
        <button className="btn btn--icon" onClick={onClose} aria-label="Close order details">
          ×
        </button>
      </header>

      <div className="segmented segmented--small order-tabs" role="tablist" aria-label="Order details">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'is-selected' : ''} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'lifecycle' && (
        <>
          <PatternTag id="state" />
          <StateDiagram order={order} />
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
        </>
      )}

      {tab === 'dispatch' && <DispatchExplain decision={order.dispatch} couriers={couriers} />}

      {tab === 'price' && (
        <>
          <PatternTag id="decorator" />
          {error && <p className="error-text">{error}</p>}
          {!details && !error && <p className="muted">Loading from order-service…</p>}
          {details && <PriceLayers breakdown={details.priceBreakdown} total={details.customerPriceMdl} />}
          {order.status === 'DELIVERED' && <p className="muted">The courier was paid {mdl(order.costMdl)} for this delivery.</p>}
        </>
      )}

      {tab === 'events' && (
        <>
          <PatternTag id="observer" />
          <ObserverEvents externalId={order.externalId} status={order.status} />
        </>
      )}
    </section>
  );
}
