import type { Courier } from '../api/types';
import { vehicleColor, vehicleLabel } from '../lib/labels';

interface CourierListProps {
  couriers: Courier[];
  selectedCourierId: string | null;
  onSelect: (courierId: string) => void;
}

export function CourierList({ couriers, selectedCourierId, onSelect }: CourierListProps) {
  const maxDeliveries = Math.max(1, ...couriers.map((c) => c.completedDeliveries));
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Courier</th>
          <th>Vehicle</th>
          <th>Status</th>
          <th>Deliveries</th>
          <th className="num">Distance</th>
        </tr>
      </thead>
      <tbody>
        {couriers.map((c) => (
          <tr
            key={c.id}
            className={c.id === selectedCourierId ? 'is-selected' : ''}
            onClick={() => onSelect(c.id)}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(c.id);
              }
            }}
          >
            <td className="strong">
              {c.id} <span className="muted">{c.name}</span>
            </td>
            <td>
              <span className="vehicle-dot" style={{ background: vehicleColor[c.vehicle] }} aria-hidden />
              {vehicleLabel[c.vehicle]}
            </td>
            <td>
              {c.status === 'BUSY' ? (
                <span>
                  Delivering <span className="strong">{c.currentOrderId}</span>
                </span>
              ) : (
                <span className="muted">Available</span>
              )}
            </td>
            <td>
              <div className="workload">
                <span className="workload__bar">
                  <span
                    style={{ width: `${(c.completedDeliveries / maxDeliveries) * 100}%`, background: vehicleColor[c.vehicle] }}
                  />
                </span>
                <span className="workload__count">{c.completedDeliveries}</span>
              </div>
            </td>
            <td className="num">{c.totalKm.toFixed(1)} km</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
