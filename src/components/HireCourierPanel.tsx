import type { VehicleType } from '../api/types';
import { vehicleLabel } from '../lib/labels';
import { VehicleGlyph } from './map/Glyphs';

const vehicles: { type: VehicleType; facts: string }[] = [
  { type: 'BICYCLE', facts: '15 km/h, carries up to 8 kg, 8 km range. Cheapest per km.' },
  { type: 'SCOOTER', facts: '25 km/h, carries up to 20 kg, 15 km range.' },
  { type: 'CAR', facts: '35 km/h, carries up to 50 kg, any distance. Most expensive per km.' },
];

interface HireCourierPanelProps {
  vehicle: VehicleType;
  error: string | null;
  onVehicle: (vehicle: VehicleType) => void;
  onCancel: () => void;
}

/** Shown while hiring a courier: choose the vehicle, then click a street corner on the map. */
export function HireCourierPanel({ vehicle, error, onVehicle, onCancel }: HireCourierPanelProps) {
  return (
    <section className="place-order" aria-label="Hire a courier">
      <header className="place-order__header">
        <h3>Hire a courier</h3>
        <button className="btn btn--icon" onClick={onCancel} aria-label="Stop hiring">
          ×
        </button>
      </header>
      <div className="vehicle-options" role="radiogroup" aria-label="Vehicle">
        {vehicles.map((v) => (
          <button
            key={v.type}
            type="button"
            role="radio"
            aria-checked={vehicle === v.type}
            className={`vehicle-option${vehicle === v.type ? ' is-selected' : ''}`}
            onClick={() => onVehicle(v.type)}
          >
            <svg viewBox="-0.55 -0.55 1.1 1.1" width="30" height="30" aria-hidden>
              <VehicleGlyph vehicle={v.type} />
            </svg>
            <span className="vehicle-option__name">{vehicleLabel[v.type]}</span>
            <span className="vehicle-option__facts">{v.facts}</span>
          </button>
        ))}
      </div>
      <p className="muted">Click the street corner where the new courier starts. They can take orders right away.</p>
      {error && (
        <p className="error-banner" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
