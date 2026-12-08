import type { Courier, DispatchDecision } from '../../api/types';
import { strategyLabel, vehicleColor, vehicleLabel } from '../../lib/labels';
import { PatternTag } from '../../patterns/PatternTag';

interface DispatchExplainProps {
  decision: DispatchDecision | null | undefined;
  couriers: Courier[];
}

/** Why this courier: the eligibility chain step by step, then the strategy's scores. */
export function DispatchExplain({ decision, couriers }: DispatchExplainProps) {
  if (!decision) {
    return <p className="muted">This order has not been assigned yet. When it is, you will see why that courier was chosen.</p>;
  }
  const vehicleOf = (id: string) => couriers.find((c) => c.id === id)?.vehicle;
  const sorted = [...decision.scores].sort((a, b) => a.score - b.score);
  const best = sorted[0]?.score ?? 0;
  const worst = sorted[sorted.length - 1]?.score ?? 1;

  const Chip = ({ id, out }: { id: string; out?: boolean }) => {
    const vehicle = vehicleOf(id);
    return (
      <span className={`courier-chip${out ? ' is-out' : ''}`} title={vehicle ? vehicleLabel[vehicle] : undefined}>
        <span className="vehicle-dot" style={{ background: vehicle ? vehicleColor[vehicle] : 'var(--faint)' }} aria-hidden />
        {id}
      </span>
    );
  };

  return (
    <div className="dispatch">
      <h4>
        1. Who can take it? <PatternTag id="chain" />
      </h4>
      <ol className="dispatch__steps">
        <li>
          <span className="dispatch__rule">All couriers</span>
          <span className="dispatch__chips">
            {(decision.steps[0]?.before ?? []).map((id) => (
              <Chip key={id} id={id} />
            ))}
          </span>
        </li>
        {decision.steps.map((step) => (
          <li key={step.rule}>
            <span className="dispatch__rule">{step.rule}</span>
            <span className="dispatch__chips">
              {step.before.map((id) => (
                <Chip key={id} id={id} out={!step.passed.includes(id)} />
              ))}
            </span>
          </li>
        ))}
      </ol>

      <h4>
        2. Which one is best? <PatternTag id="strategy" />
      </h4>
      <p className="muted">
        {strategyLabel[decision.strategy]} scores each eligible courier by <strong>{decision.scoreLabel.toLowerCase()}</strong>. The
        lowest score wins.
      </p>
      <ul className="dispatch__scores">
        {sorted.map((s) => {
          const width = worst === best ? 100 : 25 + ((s.score - best) / (worst - best)) * 75;
          const chosen = s.courierId === decision.chosenCourierId;
          return (
            <li key={s.courierId} className={chosen ? 'is-chosen' : ''}>
              <Chip id={s.courierId} />
              <span className="dispatch__bar">
                <span style={{ width: `${width}%` }} />
              </span>
              <span className="dispatch__score">{s.score}</span>
              {chosen && <span className="badge">Chosen</span>}
            </li>
          );
        })}
      </ul>
      <p className="muted">Decided at minute {decision.minute}.</p>
    </div>
  );
}
