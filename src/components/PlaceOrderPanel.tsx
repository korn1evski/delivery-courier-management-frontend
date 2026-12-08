import { useState } from 'react';
import type { OrderKind, Point } from '../api/types';
import { orderKindLabel } from '../lib/labels';
import { deliveryLimit } from '../lib/streets';
import type { PlacingState } from './CityMap';
import { PatternTag } from '../patterns/PatternTag';

type OrderPlacing = Extract<PlacingState, { kind: 'order' }>;

interface PlaceOrderPanelProps {
  placing: OrderPlacing;
  busy: boolean;
  error: string | null;
  onSubmit: (order: { type: OrderKind; weightKg: number; express: boolean; pickup: Point; dropoff: Point }) => void;
  onBack: () => void;
  onCancel: () => void;
}

const kinds: OrderKind[] = ['FOOD', 'GROCERY', 'PARCEL'];
const creators: Record<OrderKind, string> = { FOOD: 'FoodOrderCreator', GROCERY: 'GroceryOrderCreator', PARCEL: 'ParcelOrderCreator' };
const products: Record<OrderKind, string> = { FOOD: 'FoodOrder', GROCERY: 'GroceryOrder', PARCEL: 'ParcelOrder' };

/** Shown while the user places an order: pick a shop, pick a customer, then the details. */
export function PlaceOrderPanel({ placing, busy, error, onSubmit, onBack, onCancel }: PlaceOrderPanelProps) {
  const [type, setType] = useState<OrderKind>('FOOD');
  const [weightKg, setWeight] = useState(2);
  const [express, setExpress] = useState(false);

  const steps = [
    { key: 'pickup', label: 'Choose the shop' },
    { key: 'dropoff', label: 'Choose the customer' },
    { key: 'details', label: 'Order details' },
  ] as const;
  const current = steps.findIndex((s) => s.key === placing.stage);

  return (
    <section className="place-order" aria-label="Place an order">
      <header className="place-order__header">
        <h3>
          Place an order <PatternTag id="factory-method" />
        </h3>
        <button className="btn btn--icon" onClick={onCancel} aria-label="Stop placing an order">
          ×
        </button>
      </header>

      <ol className="place-steps">
        {steps.map((s, i) => (
          <li key={s.key} className={i < current ? 'is-done' : i === current ? 'is-current' : ''}>
            {s.label}
          </li>
        ))}
      </ol>

      {placing.stage === 'pickup' && (
        <p className="muted">Click a shop on the map (dark squares), or any street corner to open a new one.</p>
      )}
      {placing.stage === 'dropoff' && <p className="muted">Click the street corner where the customer lives.</p>}
      {error && placing.stage !== 'details' && (
        <p className="error-banner" role="alert">
          {error}
        </p>
      )}

      {placing.stage === 'details' && placing.pickup && placing.dropoff && (
        <form
          className="place-order__form"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ type, weightKg, express, pickup: placing.pickup!, dropoff: placing.dropoff! });
          }}
        >
          <div className="segmented" role="radiogroup" aria-label="Order type">
            {kinds.map((k) => (
              <button
                type="button"
                key={k}
                role="radio"
                aria-checked={type === k}
                className={type === k ? 'is-selected' : ''}
                onClick={() => setType(k)}
              >
                {orderKindLabel[k]}
              </button>
            ))}
          </div>
          <p className="factory-line">
            <code>{creators[type]}</code> builds a <code>{products[type]}</code>:{' '}
            {type === 'FOOD' && `up to 5 kg, within ${deliveryLimit.FOOD} min, no insurance.`}
            {type === 'GROCERY' && `up to 15 kg, within ${deliveryLimit.GROCERY} min, no insurance.`}
            {type === 'PARCEL' && `up to 30 kg, within ${deliveryLimit.PARCEL} min.`}
          </p>

          <div className="field">
            <label htmlFor="weight">Weight</label>
            <div className="field__row">
              <input
                id="weight"
                type="range"
                min={0.5}
                max={30}
                step={0.5}
                value={weightKg}
                onChange={(e) => setWeight(Number(e.target.value))}
              />
              <output htmlFor="weight">{weightKg} kg</output>
            </div>
          </div>

          <label className="check">
            <input type="checkbox" checked={express} onChange={(e) => setExpress(e.target.checked)} />
            Express delivery (+40%)
          </label>

          {error && (
            <p className="error-banner" role="alert">
              {error}
            </p>
          )}

          <div className="button-row">
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? 'Placing…' : 'Place order'}
            </button>
            <button type="button" className="btn btn--quiet" onClick={onBack}>
              Change customer
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
