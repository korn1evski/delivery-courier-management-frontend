import { useEffect, useState, type CSSProperties } from 'react';
import { api } from '../api/client';
import type { ComparisonResult, ReportNode, RunConfig, RunSnapshot, RunSummary, StrategyType } from '../api/types';
import { DeliveryTimeline } from '../components/charts/DeliveryTimeline';
import { WorkloadChart } from '../components/charts/WorkloadChart';
import { ReportTree } from '../components/ReportTree';
import { SetupForm } from '../components/SetupForm';
import { mdl, strategyColor, strategyDescription, strategyLabel } from '../lib/labels';
import { PatternTag } from '../patterns/PatternTag';
import { RaceView } from './RaceView';

interface Metric {
  label: string;
  value: (r: RunSummary) => number;
  format: (v: number) => string;
  /** Which direction wins. */
  better: 'higher' | 'lower';
  winnerNote: string;
}

const spread = (r: RunSummary) => {
  const counts = Object.values(r.workloadByCourier);
  return counts.length === 0 ? 0 : Math.max(...counts) - Math.min(...counts);
};

const metrics: Metric[] = [
  { label: 'Delivered', value: (r) => r.delivered, format: (v) => String(v), better: 'higher', winnerNote: 'Most deliveries' },
  { label: 'Average delivery time', value: (r) => r.averageDeliveryMinutes, format: (v) => `${v} min`, better: 'lower', winnerNote: 'Fastest' },
  { label: 'Courier cost', value: (r) => r.totalCostMdl, format: mdl, better: 'lower', winnerNote: 'Cheapest' },
  { label: 'Workload spread', value: spread, format: (v) => `${v} ${v === 1 ? 'order' : 'orders'}`, better: 'lower', winnerNote: 'Most even' },
];

type StatsState =
  | { phase: 'idle' }
  | { phase: 'collecting'; received: number; expected: number }
  | { phase: 'ready'; report: ReportNode }
  | { phase: 'failed'; message: string };

type Mode = 'instant' | 'race';

export function CompareView() {
  const [mode, setMode] = useState<Mode>('instant');
  const [raceConfig, setRaceConfig] = useState<RunConfig | null>(null);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [runs, setRuns] = useState<RunSnapshot[]>([]);
  const [stats, setStats] = useState<StatsState>({ phase: 'idle' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const compare = async (config: RunConfig) => {
    if (mode === 'race') {
      // A new object each time, so pressing the button again starts a new race.
      setRaceConfig({ ...config });
      return;
    }
    setBusy(true);
    setError(null);
    setResult(null);
    setRuns([]);
    setStats({ phase: 'idle' });
    try {
      const comparison = await api.compare(config);
      setResult(comparison);
      setRuns(await Promise.all(comparison.runs.map((r) => api.getRun(r.runId))));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  // Statistics arrive asynchronously through RabbitMQ: wait until every event has been received.
  useEffect(() => {
    if (!result) return;
    const expected = result.runs.reduce((sum, r) => sum + r.orderEventsSent, 0);
    let cancelled = false;
    let attempts = 0;

    const poll = async () => {
      if (cancelled) return;
      attempts++;
      try {
        const progress = await api.comparisonProgress(result.comparisonId);
        const received = progress.reduce((sum, p) => sum + p.eventsReceived, 0);
        if (cancelled) return;
        if (received >= expected) {
          const report = await api.comparisonReport(result.comparisonId);
          if (!cancelled) setStats({ phase: 'ready', report });
          return;
        }
        setStats({ phase: 'collecting', received, expected });
      } catch (e) {
        if (!cancelled) setStats({ phase: 'failed', message: (e as Error).message });
        return;
      }
      if (attempts >= 60) {
        setStats({ phase: 'failed', message: 'Statistics are still incomplete after a minute. Is statistics-service running?' });
        return;
      }
      setTimeout(poll, 500);
    };

    setStats({ phase: 'collecting', received: 0, expected });
    poll();
    return () => {
      cancelled = true;
    };
  }, [result]);

  const ordered: RunSummary[] = result
    ? (['NEAREST', 'LOWEST_COST', 'LEAST_LOADED'] as StrategyType[])
        .map((s) => result.runs.find((r) => r.strategy === s))
        .filter((r): r is RunSummary => r !== undefined)
    : [];

  return (
    <div className="compare-view">
      <aside className="panel panel--setup">
        <h2 className="panel__title">
          Compare strategies <PatternTag id="prototype" />
        </h2>
        <div className="segmented mode-switch" role="tablist" aria-label="Comparison mode">
          <button role="tab" aria-selected={mode === 'instant'} className={mode === 'instant' ? 'is-selected' : ''} onClick={() => setMode('instant')}>
            Instant results
          </button>
          <button role="tab" aria-selected={mode === 'race'} className={mode === 'race' ? 'is-selected' : ''} onClick={() => setMode('race')}>
            Live race
          </button>
        </div>
        <p className="panel__intro">
          {mode === 'instant'
            ? 'The scenario is generated once from the seed. Each strategy then runs on its own copy to the end, so the strategy is the only difference between the three runs.'
            : 'Three cities are generated from the same seed and run live, side by side: same couriers, same orders, different dispatch strategy.'}
        </p>
        <SetupForm withStrategy={false} submitLabel={mode === 'instant' ? 'Run comparison' : 'Start race'} busy={busy} onSubmit={compare} />
        {error && (
          <p className="error-banner" role="alert">
            {error}
          </p>
        )}
      </aside>

      <section className="compare-results">
        {mode === 'race' && raceConfig && <RaceView config={raceConfig} />}
        {mode === 'race' && !raceConfig && (
          <div className="compare-empty">
            <h1>Watch the strategies race</h1>
            <p>Start a race to see the same city dispatched three ways at once. Speed it up or pause all three together.</p>
          </div>
        )}

        {mode === 'instant' && !result && (
          <div className="compare-empty">
            <h1>Same city, three dispatchers</h1>
            <p>
              Run a comparison to see which strategy delivers fastest, which is cheapest and which shares the work most
              evenly between couriers.
            </p>
          </div>
        )}

        {mode === 'instant' && result && (
          <>
            <header className="compare-header">
              <h1>
                {result.orderCount} orders, {result.courierCount} couriers, seed {result.seed}
              </h1>
            </header>

            <div className="strategy-grid">
              {ordered.map((run) => (
                <article key={run.runId} className="strategy-col" style={{ '--accent': strategyColor[run.strategy] } as CSSProperties}>
                  <h2>{strategyLabel[run.strategy]}</h2>
                  <p className="muted">{strategyDescription[run.strategy]}</p>
                  <dl>
                    {metrics.map((m) => {
                      const values = ordered.map(m.value);
                      const best = m.better === 'higher' ? Math.max(...values) : Math.min(...values);
                      const worst = m.better === 'higher' ? Math.min(...values) : Math.max(...values);
                      const value = m.value(run);
                      const isBest = value === best && best !== worst;
                      const max = Math.max(...values, 0.0001);
                      return (
                        <div key={m.label} className={`cmp-metric${isBest ? ' is-best' : ''}`}>
                          <dt>{m.label}</dt>
                          <dd>
                            <span className="cmp-metric__value">{m.format(value)}</span>
                            {isBest && <span className="badge">{m.winnerNote}</span>}
                          </dd>
                          <div className="cmp-metric__bar" aria-hidden>
                            <span style={{ width: `${(value / max) * 100}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </dl>
                </article>
              ))}
            </div>

            {runs.length > 0 && (
              <div className="chart-grid">
                <figure className="chart-card">
                  <figcaption>
                    <h3>Deliveries over time</h3>
                    <p className="muted">Completed deliveries by virtual minute. Steeper means faster.</p>
                  </figcaption>
                  <DeliveryTimeline runs={runs} />
                </figure>
                <figure className="chart-card">
                  <figcaption>
                    <h3>Deliveries per courier</h3>
                    <p className="muted">How the work was shared. Even bars mean a fair distribution.</p>
                  </figcaption>
                  <WorkloadChart runs={runs} />
                </figure>
              </div>
            )}

            <section className="stats-section" aria-live="polite">
              <div className="stats-section__head">
                <h3>
                  Report from statistics-service <PatternTag id="composite" /> <PatternTag id="observer" />
                </h3>
                <p className="muted">Built from the order events that order-service published to RabbitMQ.</p>
              </div>
              {stats.phase === 'collecting' && (
                <div className="collecting">
                  <p>
                    Collecting statistics: {stats.received} of {stats.expected} events received
                  </p>
                  <div className="progress">
                    <span style={{ width: `${(stats.received / Math.max(1, stats.expected)) * 100}%` }} />
                  </div>
                </div>
              )}
              {stats.phase === 'failed' && <p className="error-text">{stats.message}</p>}
              {stats.phase === 'ready' && <ReportTree report={stats.report} />}
            </section>
          </>
        )}
      </section>
    </div>
  );
}
