import type { CommandType, RunSnapshot } from '../api/types';
import { pad3, runStateLabel, strategyLabel } from '../lib/labels';

interface RunControlsProps {
  snapshot: RunSnapshot;
  busy: boolean;
  onCommand: (type: CommandType, minutes?: number) => void;
  onNewRun: () => void;
}

/** Start / pause / resume / step / stop. Each button sends one Command object to the backend. */
export function RunControls({ snapshot, busy, onCommand, onNewRun }: RunControlsProps) {
  const { state, minute } = snapshot.summary;
  const progress = Math.min(100, (minute / snapshot.durationMinutes) * 100);

  // Order creation times, drawn as ticks on the time bar.
  const creationTicks = snapshot.orders.map((o) => o.createdAt);

  return (
    <div className="run-controls">
      <div className="run-controls__top">
        <div className="run-title">
          <span className={`state-dot state-dot--${state.toLowerCase()}`} aria-hidden />
          <span className="run-title__strategy">{strategyLabel[snapshot.summary.strategy]}</span>
          <span className="run-title__state">{runStateLabel[state]}</span>
        </div>

        <div className="button-row" role="group" aria-label="Run controls">
          {state === 'CREATED' && (
            <>
              <button className="btn btn--primary" disabled={busy} onClick={() => onCommand('START')}>
                Start
              </button>
              <button className="btn" disabled={busy} onClick={() => onCommand('STEP', 5)}>
                Step 5 min
              </button>
            </>
          )}
          {state === 'RUNNING' && (
            <>
              <button className="btn btn--primary" disabled={busy} onClick={() => onCommand('PAUSE')}>
                Pause
              </button>
              <button className="btn btn--quiet" disabled={busy} onClick={() => onCommand('STOP')}>
                Stop
              </button>
            </>
          )}
          {state === 'PAUSED' && (
            <>
              <button className="btn btn--primary" disabled={busy} onClick={() => onCommand('RESUME')}>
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

      <div className="timebar">
        <div className="timebar__clock">
          <span className="timebar__minute">{pad3(minute)}</span>
          <span className="timebar__of">of {snapshot.durationMinutes} min</span>
        </div>
        <div className="timebar__track" aria-label={`Virtual minute ${minute} of ${snapshot.durationMinutes}`}>
          {creationTicks.map((t, i) => (
            <span
              key={i}
              className="timebar__tick"
              style={{ left: `${(t / snapshot.durationMinutes) * 100}%` }}
            />
          ))}
          <span className="timebar__fill" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}
