import type { ReactNode } from 'react';
import type { VehicleType } from '../api/types';
import { vehicleLabel } from '../lib/labels';
import { CancelledBadge, DeliveredBadge, PackageBadge, StoreGlyph, VehicleGlyph, WaitingCustomer } from './map/Glyphs';

const vehicles: VehicleType[] = ['BICYCLE', 'SCOOTER', 'CAR'];

function Symbol({ children, label, size = 1.5 }: { children: ReactNode; label: string; size?: number }) {
  const half = size / 2;
  return (
    <li>
      <svg viewBox={`${-half} ${-half} ${size} ${size}`} width="22" height="22" aria-hidden>
        {children}
      </svg>
      {label}
    </li>
  );
}

/** Explains every symbol on the map. */
export function MapLegend() {
  return (
    <div className="legend">
      <ul aria-label="Couriers">
        {vehicles.map((v) => (
          <Symbol key={v} label={vehicleLabel[v]}>
            <VehicleGlyph vehicle={v} />
          </Symbol>
        ))}
        <Symbol label="Carrying an order" size={1.8}>
          <g transform="translate(-0.15 0.15)">
            <VehicleGlyph vehicle="CAR" />
            <PackageBadge />
          </g>
        </Symbol>
      </ul>
      <ul aria-label="Places">
        <Symbol label="Shop (pickup point)">
          <StoreGlyph />
        </Symbol>
        <Symbol label="Customer waiting (ring = time used)">
          <WaitingCustomer used={0.6} />
        </Symbol>
        <Symbol label="Delivered on time">
          <DeliveredBadge late={false} />
        </Symbol>
        <Symbol label="Delivered late">
          <DeliveredBadge late />
        </Symbol>
        <Symbol label="Cancelled">
          <CancelledBadge />
        </Symbol>
      </ul>
    </div>
  );
}
