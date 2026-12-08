import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import type { OrderHistoryEntry, OrderStatus } from '../../api/types';
import { statusLabel } from '../../lib/labels';

const listeners = [
  { name: 'History', text: 'writes every change to the order_history table (shown below)' },
  { name: 'RabbitMQ forwarder', text: 'sends the event to statistics-service' },
  { name: 'Late-delivery notifier', text: 'warns when a delivery is over its time limit' },
];

/** What happened when this order changed status: the listeners notified and the history they wrote. */
export function ObserverEvents({ externalId, status }: { externalId: string; status: OrderStatus }) {
  const [history, setHistory] = useState<OrderHistoryEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    api
      .orderHistory(externalId)
      .then((h) => !ignore && setHistory(h))
      .catch((e: Error) => !ignore && setError(e.message));
    return () => {
      ignore = true;
    };
  }, [externalId, status]);

  return (
    <div className="observer">
      <p className="muted">On every status change, order-service notifies three listeners. It does not know what they do:</p>
      <ul className="observer__listeners">
        {listeners.map((l) => (
          <li key={l.name}>
            <strong>{l.name}</strong> {l.text}
          </li>
        ))}
      </ul>
      <h4>History written by the listener</h4>
      {error && <p className="error-text">{error}</p>}
      {history && history.length === 0 && <p className="muted">No history yet.</p>}
      {history && history.length > 0 && (
        <ol className="observer__history">
          {history.map((h, i) => (
            <li key={i}>
              <span className="event__minute">min {h.minute}</span>
              <span>
                {h.fromStatus ? `${statusLabel[h.fromStatus]} → ` : ''}
                <strong>{statusLabel[h.toStatus]}</strong>
                {h.courierId ? ` · ${h.courierId}` : ''}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
