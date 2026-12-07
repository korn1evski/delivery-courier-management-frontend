import { useState } from 'react';
import type { Order } from '../api/types';
import { isActive, orderKindLabel, statusLabel } from '../lib/labels';

type Filter = 'all' | 'active' | 'done';

interface OrderListProps {
  orders: Order[];
  selectedOrderId: string | null;
  onSelect: (orderId: string) => void;
}

export function StatusPill({ status }: { status: Order['status'] }) {
  return <span className={`pill pill--${status.toLowerCase().replace('_', '-')}`}>{statusLabel[status]}</span>;
}

export function OrderList({ orders, selectedOrderId, onSelect }: OrderListProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const visible = orders.filter((o) =>
    filter === 'all' ? true : filter === 'active' ? isActive(o.status) : !isActive(o.status),
  );
  const activeCount = orders.filter((o) => isActive(o.status)).length;

  if (orders.length === 0) {
    return <p className="empty">No orders yet. They appear as the virtual clock reaches their creation time.</p>;
  }

  return (
    <div className="list">
      <div className="segmented segmented--small" role="tablist" aria-label="Filter orders">
        {(
          [
            ['all', `All ${orders.length}`],
            ['active', `Active ${activeCount}`],
            ['done', `Finished ${orders.length - activeCount}`],
          ] as [Filter, string][]
        ).map(([value, label]) => (
          <button
            key={value}
            role="tab"
            aria-selected={filter === value}
            className={filter === value ? 'is-selected' : ''}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <table className="table">
        <thead>
          <tr>
            <th>Order</th>
            <th>Type</th>
            <th>Status</th>
            <th>Courier</th>
            <th className="num">Time</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((o) => (
            <tr
              key={o.id}
              className={o.id === selectedOrderId ? 'is-selected' : ''}
              onClick={() => onSelect(o.id)}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(o.id);
                }
              }}
            >
              <td className="strong">
                {o.id}
                {o.express && <span className="tag" title="Express delivery">Express</span>}
              </td>
              <td>
                {orderKindLabel[o.type]} <span className="muted">{o.weightKg} kg</span>
              </td>
              <td>
                <StatusPill status={o.status} />
              </td>
              <td>{o.courierId ?? <span className="muted">–</span>}</td>
              <td className="num">
                {o.deliveredAt !== null ? `${o.deliveredAt - o.createdAt} min` : <span className="muted">from {o.createdAt}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
