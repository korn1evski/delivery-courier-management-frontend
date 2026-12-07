import { useState } from 'react';
import type { RunConfig, StrategyType } from '../api/types';
import { strategyDescription, strategyLabel } from '../lib/labels';

const strategies: StrategyType[] = ['NEAREST', 'LOWEST_COST', 'LEAST_LOADED'];

export const defaultConfig: Required<Pick<RunConfig, 'orderCount' | 'courierCount' | 'durationMinutes' | 'seed'>> = {
  orderCount: 20,
  courierCount: 5,
  durationMinutes: 240,
  seed: 42,
};

interface SetupFormProps {
  /** Show the strategy picker (live run) or not (comparison runs every strategy). */
  withStrategy: boolean;
  submitLabel: string;
  busy: boolean;
  onSubmit: (config: RunConfig) => void;
}

function NumberField(props: {
  id: string;
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="field">
      <label htmlFor={props.id}>{props.label}</label>
      <div className="field__row">
        <input
          id={props.id}
          type="range"
          min={props.min}
          max={props.max}
          step={props.step ?? 1}
          value={props.value}
          onChange={(e) => props.onChange(Number(e.target.value))}
        />
        <output htmlFor={props.id}>{props.value}</output>
      </div>
      <p className="field__hint">{props.hint}</p>
    </div>
  );
}

export function SetupForm({ withStrategy, submitLabel, busy, onSubmit }: SetupFormProps) {
  const [orderCount, setOrderCount] = useState(defaultConfig.orderCount);
  const [courierCount, setCourierCount] = useState(defaultConfig.courierCount);
  const [durationMinutes, setDuration] = useState(defaultConfig.durationMinutes);
  const [seed, setSeed] = useState(defaultConfig.seed);
  const [strategy, setStrategy] = useState<StrategyType>('NEAREST');

  return (
    <form
      className="setup"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ orderCount, courierCount, durationMinutes, seed, ...(withStrategy ? { strategy } : {}) });
      }}
    >
      <NumberField id="orders" label="Orders" hint="Created during the first 60% of the run." value={orderCount} min={1} max={100} onChange={setOrderCount} />
      <NumberField id="couriers" label="Couriers" hint="Bicycle, scooter and car, in turn." value={courierCount} min={1} max={20} onChange={setCourierCount} />
      <NumberField id="duration" label="Duration" hint="Virtual minutes." value={durationMinutes} min={60} max={480} step={30} onChange={setDuration} />

      <div className="field">
        <label htmlFor="seed">Seed</label>
        <div className="field__row">
          <input
            id="seed"
            type="number"
            min={0}
            value={seed}
            onChange={(e) => setSeed(Number(e.target.value))}
            className="input"
          />
          <button type="button" className="btn btn--quiet" onClick={() => setSeed(Math.floor(Math.random() * 10000))}>
            Random
          </button>
        </div>
        <p className="field__hint">The same seed always creates the same city, orders and couriers.</p>
      </div>

      {withStrategy && (
        <fieldset className="field">
          <legend>Dispatch strategy</legend>
          <div className="strategy-options">
            {strategies.map((s) => (
              <label key={s} className={`strategy-option${strategy === s ? ' is-selected' : ''}`}>
                <input type="radio" name="strategy" value={s} checked={strategy === s} onChange={() => setStrategy(s)} />
                <span className="strategy-option__name">{strategyLabel[s]}</span>
                <span className="strategy-option__text">{strategyDescription[s]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <button type="submit" className="btn btn--primary btn--wide" disabled={busy}>
        {busy ? 'Working…' : submitLabel}
      </button>
    </form>
  );
}
