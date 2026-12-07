import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { api } from '../api/client';
import type { RunConfig, RunSnapshot, StrategyType } from '../api/types';
import { CityMap } from '../components/CityMap';
import { useRunStream } from '../hooks/useRunStream';
import { mdl, pad3, strategyColor, strategyLabel } from '../lib/labels';
import { deliveryLimit } from '../lib/streets';
import { PatternTag } from '../patterns/PatternTag';

const strategies: StrategyType[] = ['NEAREST', 'LOWEST_COST', 'LEAST_LOADED'];
const speeds = [1, 2, 4, 8];

interface LaneProps {
  initial: RunSnapshot;
  onUpdate: (snapshot: RunSnapshot) => void;
  /** What this strategy won once all runs finished, e.g. "Fastest". */
  wins: string[];
}

const spread = (s: RunSnapshot) => {
  const counts = s.couriers.map((c) => c.completedDeliveries);
  return counts.length ? Math.max(...counts) - Math.min(...counts) : 0;
};

/** Winner of each metric (ties share the title), like the instant comparison. */
function winners(snapshots: RunSnapshot[]): Record<string, string[]> {
  const result: Record<string, string[]> = Object.fromEntries(snapshots.map((s) => [s.id, [] as string[]]));
  const award = (title: string, value: (s: RunSnapshot) => number) => {
    const values = snapshots.map(value);
    const best = Math.min(...values);
    if (values.every((v) => v === best)) return;
    snapshots.forEach((s, i) => values[i] === best && result[s.id].push(title));
  };
  award('Most deliveries', (s) => -s.summary.delivered);
  award('Fastest', (s) => s.summary.averageDeliveryMinutes);
  award('Cheapest', (s) => s.summary.totalCostMdl);
  award('Most even', spread);
  return result;
}

function onTimeRate(s: RunSnapshot) {
  const delivered = s.orders.filter((o) => o.status === 'DELIVERED' && o.deliveredAt !== null);
  if (delivered.length === 0) return null;
  const onTime = delivered.filter((o) => o.deliveredAt! - o.createdAt <= deliveryLimit[o.type]).length;
  return Math.round((onTime / delivered.length) * 100);
}

/** One strategy's run: live map and scoreboard. */
function Lane({ initial, onUpdate, wins }: LaneProps) {
  const { snapshot } = useRunStream(initial.id, initial);
  useEffect(() => {
    if (snapshot) onUpdate(snapshot);
  }, [snapshot, onUpdate]);
  if (!snapshot) return null;
  const s = snapshot.summary;
  const finished = s.state === 'FINISHED';
  const rate = onTimeRate(snapshot);
  return (
    <article className="lane" style={{ '--accent': strategyColor[s.strategy] } as CSSProperties}>
      <header className="lane__header">
        <h2>{strategyLabel[s.strategy]}</h2>
        {finished && (
          <span className="lane__wins">
            {wins.map((w) => (
              <span key={w} className="badge">
                {w}
              </span>
            ))}
          </span>
        )}
      </header>
      <div className="lane__map">
        <CityMap
          gridSize={snapshot.gridSize}
          seed={snapshot.seed}
          minute={s.minute}
          couriers={snapshot.couriers}
          orders={snapshot.orders}
          compact
        />
      </div>
      <dl className="lane__stats">
        <div>
          <dt>Delivered</dt>
          <dd>
            {s.delivered}/{s.totalOrders}
          </dd>
        </div>
        <div>
          <dt>Average</dt>
          <dd>{s.delivered ? `${s.averageDeliveryMinutes} min` : '–'}</dd>
        </div>
        <div>
          <dt>Cost</dt>
          <dd>{mdl(s.totalCostMdl)}</dd>
        </div>
        <div>
          <dt>On time</dt>
          <dd>{rate === null ? '–' : `${rate}%`}</dd>
        </div>
      </dl>
      <div className="lane__bar" aria-hidden>
        <span style={{ width: `${(s.delivered / Math.max(1, s.totalOrders)) * 100}%` }} />
      </div>
    </article>
  );
}

/**
 * Race mode: three runs created from the same seed (so the same city, couriers and orders),
 * one per strategy, started together and shown live side by side.
 */
export function RaceView({ config }: { config: RunConfig }) {
  const [runs, setRuns] = useState<RunSnapshot[]>([]);
  const [latest, setLatest] = useState<Record<string, RunSnapshot>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setRuns([]);
    setLatest({});
    setError(null);
    setPaused(false);
    setSpeed(2);
    (async () => {
      try {
        const created = await Promise.all(strategies.map((strategy) => api.createRun({ ...config, strategy })));
        await Promise.all(created.map((r) => api.command(r.id, 'SPEED', undefined, 2)));
        await Promise.all(created.map((r) => api.command(r.id, 'START')));
        if (!cancelled) setRuns(created);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [config]);

  // Stable callback: lanes report each new snapshot here.
  const onUpdate = useCallback((snapshot: RunSnapshot) => setLatest((current) => ({ ...current, [snapshot.id]: snapshot })), []);
  const snapshots = runs.map((r) => latest[r.id] ?? r);
  const allFinished = snapshots.length > 0 && snapshots.every((s) => s.summary.state === 'FINISHED');
  const minute = Math.max(0, ...snapshots.map((s) => s.summary.minute));

  const wins = allFinished ? winners(snapshots) : {};

  const commandAll = async (type: 'PAUSE' | 'RESUME' | 'SPEED', value?: number) => {
    setBusy(true);
    try {
      const active = snapshots.filter((s) => s.summary.state !== 'FINISHED');
      await Promise.all(active.map((s) => api.command(s.id, type, undefined, value)));
      if (type === 'PAUSE') setPaused(true);
      if (type === 'RESUME') setPaused(false);
      if (type === 'SPEED' && value) setSpeed(value);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (error) {
    return (
      <p className="error-banner" role="alert">
        {error}
      </p>
    );
  }
  if (runs.length === 0) return <p className="muted">Setting up three identical cities…</p>;

  return (
    <section className="race" aria-label="Live race">
      <div className="race__bar">
        <div className="race__clock">
          <span className="timebar__minute">{pad3(minute)}</span>
          <span className="timebar__of">{allFinished ? 'all runs finished' : 'virtual minute'}</span>
          <PatternTag id="prototype" />
          <PatternTag id="strategy" />
        </div>
        {!allFinished && (
          <div className="button-row">
            <div className="segmented segmented--small" role="radiogroup" aria-label="Race speed">
              {speeds.map((s) => (
                <button
                  key={s}
                  role="radio"
                  aria-checked={speed === s}
                  className={speed === s ? 'is-selected' : ''}
                  disabled={busy}
                  onClick={() => commandAll('SPEED', s)}
                >
                  {s}×
                </button>
              ))}
            </div>
            <button className="btn btn--primary" disabled={busy} onClick={() => commandAll(paused ? 'RESUME' : 'PAUSE')}>
              {paused ? 'Resume all' : 'Pause all'}
            </button>
          </div>
        )}
      </div>
      <div className="race__lanes">
        {runs.map((r) => (
          <Lane key={r.id} initial={r} onUpdate={onUpdate} wins={wins[r.id] ?? []} />
        ))}
      </div>
    </section>
  );
}
