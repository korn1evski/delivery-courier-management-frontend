import type { VehicleType } from '../api/types';
import { vehicleColor, vehicleLabel } from '../lib/labels';

const vehicles: VehicleType[] = ['BICYCLE', 'SCOOTER', 'CAR'];

function VehicleSwatch({ vehicle }: { vehicle: VehicleType }) {
  const fill = vehicleColor[vehicle];
  return (
    <svg viewBox="-1 -1 2 2" width="14" height="14" aria-hidden>
      {vehicle === 'BICYCLE' && <circle r={0.7} fill={fill} />}
      {vehicle === 'SCOOTER' && <rect x={-0.55} y={-0.55} width={1.1} height={1.1} transform="rotate(45)" fill={fill} />}
      {vehicle === 'CAR' && <rect x={-0.85} y={-0.6} width={1.7} height={1.2} rx={0.3} fill={fill} />}
    </svg>
  );
}

export function MapLegend() {
  return (
    <ul className="legend">
      {vehicles.map((v) => (
        <li key={v}>
          <VehicleSwatch vehicle={v} />
          {vehicleLabel[v]}
        </li>
      ))}
      <li>
        <svg viewBox="-1 -1 2 2" width="14" height="14" aria-hidden>
          <rect x={-0.75} y={-0.75} width={1.5} height={1.5} rx={0.3} fill="var(--ink)" />
        </svg>
        Pickup point
      </li>
      <li>
        <svg viewBox="-1 -1 2 2" width="14" height="14" aria-hidden>
          <circle r={0.62} fill="#fff" stroke="var(--ink)" strokeWidth={0.32} />
        </svg>
        Customer
      </li>
    </ul>
  );
}
