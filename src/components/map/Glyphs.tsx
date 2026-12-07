import type { VehicleType } from '../../api/types';
import { vehicleColor } from '../../lib/labels';

// Map symbols, drawn in grid units (one cell = 1).

export function VehicleGlyph({ vehicle, idle }: { vehicle: VehicleType; idle?: boolean }) {
  const color = vehicleColor[vehicle];
  return (
    <g className={idle ? 'glyph-vehicle glyph-vehicle--idle' : 'glyph-vehicle'}>
      <circle r={0.42} fill={color} className="glyph-vehicle__disc" />
      {vehicle === 'BICYCLE' && (
        <g className="glyph-icon">
          <circle cx={-0.17} cy={0.08} r={0.11} />
          <circle cx={0.17} cy={0.08} r={0.11} />
          <path d="M -0.17 0.08 L -0.05 -0.12 L 0.09 0.08 Z M -0.05 -0.12 L 0.1 -0.12 L 0.17 0.08 M -0.1 -0.19 L 0 -0.19" />
        </g>
      )}
      {vehicle === 'SCOOTER' && (
        <g className="glyph-icon">
          <circle cx={-0.17} cy={0.13} r={0.08} />
          <circle cx={0.18} cy={0.13} r={0.08} />
          <path d="M -0.1 0.13 L 0.12 0.13 L 0.07 -0.2 L 0.17 -0.2 M -0.17 0.05 L -0.17 -0.02 L -0.02 -0.02" />
        </g>
      )}
      {vehicle === 'CAR' && (
        <g>
          <path
            d="M -0.25 0.07 L -0.25 -0.03 L -0.15 -0.06 L -0.09 -0.16 L 0.1 -0.16 L 0.17 -0.06 L 0.25 -0.03 L 0.25 0.07 Z"
            fill="#fff"
          />
          <circle cx={-0.13} cy={0.08} r={0.055} fill={color} stroke="#fff" strokeWidth={0.03} />
          <circle cx={0.13} cy={0.08} r={0.055} fill={color} stroke="#fff" strokeWidth={0.03} />
        </g>
      )}
    </g>
  );
}

/** Shown on a courier while it carries an order. */
export function PackageBadge() {
  return (
    <g transform="translate(0.33 -0.31)" className="glyph-package">
      <rect x={-0.15} y={-0.13} width={0.3} height={0.26} rx={0.04} />
      <path d="M -0.15 -0.04 L 0.15 -0.04 M 0 -0.13 L 0 -0.04" />
    </g>
  );
}

export function StoreGlyph() {
  return (
    <g className="glyph-store">
      <rect x={-0.34} y={-0.34} width={0.68} height={0.68} rx={0.13} />
      <path d="M -0.2 -0.1 L 0.2 -0.1 L 0.17 -0.18 L -0.17 -0.18 Z" className="glyph-store__awning" />
      <path d="M -0.16 -0.1 L -0.16 0.18 L 0.16 0.18 L 0.16 -0.1 M -0.05 0.18 L -0.05 0.04 L 0.05 0.04 L 0.05 0.18" />
    </g>
  );
}

/** Customer waiting for an order, with a ring showing how much of the delivery time is used up. */
export function WaitingCustomer({ used }: { used: number }) {
  const r = 0.4;
  const circumference = 2 * Math.PI * r;
  const fraction = Math.min(1, Math.max(0, used));
  const tone = used >= 1 ? 'late' : used >= 0.75 ? 'warn' : 'ok';
  return (
    <g className={`glyph-customer glyph-customer--${tone}`}>
      <circle r={r} className="glyph-customer__track" />
      <circle
        r={r}
        className="glyph-customer__ring"
        strokeDasharray={`${circumference * fraction} ${circumference}`}
        transform="rotate(-90)"
      />
      <circle r={0.29} className="glyph-customer__bg" />
      <path d="M -0.15 0.13 L -0.15 -0.03 L 0 -0.15 L 0.15 -0.03 L 0.15 0.13 Z" className="glyph-customer__house" />
    </g>
  );
}

export function DeliveredBadge({ late }: { late: boolean }) {
  return (
    <g className={`glyph-done${late ? ' glyph-done--late' : ''}`}>
      <circle r={0.26} />
      <path d="M -0.11 0 L -0.03 0.09 L 0.12 -0.08" />
    </g>
  );
}

export function CancelledBadge() {
  return (
    <g className="glyph-cancelled">
      <circle r={0.22} />
      <path d="M -0.08 -0.08 L 0.08 0.08 M 0.08 -0.08 L -0.08 0.08" />
    </g>
  );
}
