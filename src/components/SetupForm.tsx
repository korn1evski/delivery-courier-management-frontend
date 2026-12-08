import { useId, useState } from 'react';
import type { RoutingMode, RunConfig, StrategyType } from '../api/types';
import { strategyDescription, strategyLabel } from '../lib/labels';
import { PatternTag } from '../patterns/PatternTag';

const strategyClass: Record<StrategyType, string> = {
  NEAREST: 'NearestCourierStrategy',
  LOWEST_COST: 'LowestCostStrategy',
  LEAST_LOADED: 'LeastLoadedStrategy',
};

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
  const [routingMode, setRoutingMode] = useState<RoutingMode>('GRID');
  // Both the live run and the comparison show this form, so element ids must be unique.
  const uid = useId();

  return (
    <form
      className="setup"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ orderCount, courierCount, durationMinutes, seed, routingMode, ...(withStrategy ? { strategy } : {}) });
      }}
    >
      <NumberField id={`${uid}-orders`} label="Orders" hint="Created during the first 60% of the run." value={orderCount} min={1} max={100} onChange={setOrderCount} />
      <NumberField id={`${uid}-couriers`} label="Couriers" hint="Bicycle, scooter and car, in turn." value={courierCount} min={1} max={20} onChange={setCourierCount} />
      <NumberField id={`${uid}-duration`} label="Duration" hint="Virtual minutes." value={durationMinutes} min={60} max={480} step={30} onChange={setDuration} />

      <div className="field">
        <label htmlFor={`${uid}-seed`}>Seed</label>
        <div className="field__row">
          <input
            id={`${uid}-seed`}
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

      <fieldset className="field">
        <legend>
          Distance calculator <PatternTag id="adapter" />
        </legend>
        <div className="segmented" role="radiogroup" aria-label="Distance calculator">
          <button type="button" role="radio" aria-checked={routingMode === 'GRID'} className={routingMode === 'GRID' ? 'is-selected' : ''} onClick={() => setRoutingMode('GRID')}>
            City grid
          </button>
          <button type="button" role="radio" aria-checked={routingMode === 'MAP_API'} className={routingMode === 'MAP_API' ? 'is-selected' : ''} onClick={() => setRoutingMode('MAP_API')}>
            Map service
          </button>
        </div>
        <p className="field__hint">
          {routingMode === 'GRID'
            ? 'Counts city blocks. Used through GridRoutingAdapter.'
            : 'Asks a map client in metres over real Chișinău coordinates. Used through MapApiRoutingAdapter.'}{' '}
          The simulation code is the same either way.
        </p>
      </fieldset>

      <div className="builder-preview">
        <span className="builder-preview__title">
          What the server builds <PatternTag id="builder" />
        </span>
        <pre>
          <code>
            {`new ScenarioBuilder()
    .seed(${seed})
    .orderCount(${orderCount})
    .courierCount(${courierCount})
    .durationMinutes(${durationMinutes})
    .build();`}
            {withStrategy && `
// dispatch: ${strategyClass[strategy]}`}
            {`
// routing:  ${routingMode === 'GRID' ? 'GridRoutingAdapter' : 'MapApiRoutingAdapter'}`}
          </code>
        </pre>
      </div>

      <button type="submit" className="btn btn--primary btn--wide" disabled={busy}>
        {busy ? 'Working…' : submitLabel}
      </button>
    </form>
  );
}
