import type { CommandType, RunSnapshot } from '../api/types';
import { pad3, runStateLabel, strategyLabel } from '../lib/labels';
import { PatternTag } from '../patterns/PatternTag';

interface RunControlsProps {
  snapshot: RunSnapshot;
  busy: boolean;
  onCommand: (type: CommandType, minutes?: number, speed?: number) => void;
  onNewRun: () => void;
  placing: 'order' | 'courier' | null;
  onPlaceOrder: () => void;
  onHireCourier: () => void;
  onRushHour: () => void;
  rushBusy: boolean;
}

const speeds = [1, 2, 4, 8];

/** Run controls. Each button sends one Command object to the backend. */
export function RunControls({
  snapshot,
  busy,
  onCommand,
  onNewRun,
  placing,
  onPlaceOrder,
  onHireCourier,
  onRushHour,
  rushBusy,
}: RunControlsProps) {
  const { state, minute, speed } = snapshot.summary;
  const progress = Math.min(100, (minute / snapshot.durationMinutes) * 100);
  const creationTicks = snapshot.orders.map((o) => o.createdAt);

  return (
    <div className="run-controls">
      <div className="run-controls__top">
        <div className="run-title">
          <span className={`state-dot state-dot--${state.toLowerCase()}`} aria-hidden />
          <span className="run-title__strategy">{strategyLabel[snapshot.summary.strategy]}</span>
          <span className="run-title__state">{runStateLabel[state]}</span>
          <PatternTag id="strategy" />
        </div>
        <p className="run-scenario">
          Seed {snapshot.seed}, {snapshot.orders.length} orders so far, {snapshot.couriers.length} couriers, distances from the{' '}
          {snapshot.routing === 'grid' ? 'city grid' : 'map service'}.
          <PatternTag id="builder" />
          <PatternTag id="facade" />
        </p>

        <div className="button-row" role="group" aria-label="Run controls">
          <PatternTag id="command" align="right" />
          {state === 'CREATED' && (
            <>
              <button className="btn btn--primary" disabled={busy} onClick={() => onCommand('START')} title="Start (Space)">
                Start
              </button>
              <button className="btn" disabled={busy} onClick={() => onCommand('STEP', 5)}>
                Step 5 min
              </button>
            </>
          )}
          {state === 'RUNNING' && (
            <>
              <button className="btn btn--primary" disabled={busy} onClick={() => onCommand('PAUSE')} title="Pause (Space)">
                Pause
              </button>
              <button className="btn btn--quiet" disabled={busy} onClick={() => onCommand('STOP')}>
                Stop
              </button>
            </>
          )}
          {state === 'PAUSED' && (
            <>
              <button className="btn btn--primary" disabled={busy} onClick={() => onCommand('RESUME')} title="Resume (Space)">
                Resume
              </button>
              <button className="btn" disabled={busy} onClick={() => onCommand('STEP', 1)}>
                Step 1 min
              </button>
              <button className="btn" disabled={busy} onClick={() => onCommand('STEP', 5)}>
                Step 5 min
              </button>
              <button className="btn btn--quiet" disabled={busy} onClick={() => onCommand('STOP')}>
                Stop
              </button>
            </>
          )}
          {state === 'FINISHED' && (
            <button className="btn btn--primary" onClick={onNewRun}>
              New run
            </button>
          )}
        </div>
      </div>

      {state !== 'FINISHED' && (
        <div className="run-controls__secondary">
          <div className="speed" role="radiogroup" aria-label="Simulation speed">
            <span className="speed__label">Speed</span>
            <div className="segmented segmented--small">
              {speeds.map((s, i) => (
                <button
                  key={s}
                  role="radio"
                  aria-checked={speed === s}
                  className={speed === s ? 'is-selected' : ''}
                  disabled={busy}
                  title={`Speed ${s}× (key ${i + 1})`}
                  onClick={() => speed !== s && onCommand('SPEED', undefined, s)}
                >
                  {s}×
                </button>
              ))}
            </div>
          </div>
          <div className="button-row">
            <button
              className={`btn${placing === 'order' ? ' btn--active' : ''}`}
              onClick={onPlaceOrder}
              aria-pressed={placing === 'order'}
              title="Place an order (O)"
            >
              Place an order
            </button>
            <button
              className={`btn${placing === 'courier' ? ' btn--active' : ''}`}
              onClick={onHireCourier}
              aria-pressed={placing === 'courier'}
              title="Hire a courier (H)"
            >
              Hire a courier
            </button>
            <button className="btn" onClick={onRushHour} disabled={rushBusy} title="Five new orders at once (R)">
              {rushBusy ? 'Ordering…' : 'Rush hour'}
            </button>
          </div>
        </div>
      )}

      <div className="timebar">
        <div className="timebar__clock">
          <span className="timebar__minute">{pad3(minute)}</span>
          <span className="timebar__of">of {snapshot.durationMinutes} min</span>
        </div>
        <div className="timebar__track" aria-label={`Virtual minute ${minute} of ${snapshot.durationMinutes}`}>
          {creationTicks.map((t, i) => (
            <span key={i} className="timebar__tick" style={{ left: `${(t / snapshot.durationMinutes) * 100}%` }} />
          ))}
          <span className="timebar__fill" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}
