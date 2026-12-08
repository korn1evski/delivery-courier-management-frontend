import type { SimulationEvent } from '../api/types';
import { pad3 } from '../lib/labels';
import { patterns, type PatternId } from '../patterns/patterns';

/** Which patterns did the work behind each kind of simulation event, and how to say it plainly. */
function explain(event: SimulationEvent): { ids: PatternId[]; text: string } | null {
  switch (event.type) {
    case 'RUN':
      return { ids: ['command'], text: event.message.replace('Simulation ', 'Command executed: run ') };
    case 'DISPATCH':
      return { ids: ['chain', 'strategy'], text: event.message };
    case 'ORDER_CREATED':
      return { ids: ['factory-method', 'decorator'], text: `${event.message}; its creator validated it and priced it` };
    case 'ORDER_PLACED':
      return { ids: ['factory-method', 'decorator'], text: `${event.message}; validated by its creator` };
    case 'ORDER_ASSIGNED':
      // The DISPATCH event right after it already explains the assignment.
      return null;
    case 'ORDER_PICKED_UP':
    case 'ORDER_IN_TRANSIT':
    case 'ORDER_DELIVERED':
      return { ids: ['state', 'observer'], text: `${event.message}; state changed, listeners notified` };
    case 'ORDER_CANCELLED':
      return { ids: ['state'], text: `${event.message}; allowed by its current state` };
    case 'CANCEL_REJECTED':
      return { ids: ['state'], text: `${event.message}; refused by its current state` };
    default:
      return null;
  }
}

/** Live feed of the design patterns at work, shown with the patterns view on. */
export function PatternActivity({ events }: { events: SimulationEvent[] }) {
  const items = [...events]
    .reverse()
    .map((e, i) => ({ e, i, info: explain(e) }))
    .filter((x) => x.info !== null)
    .slice(0, 8);

  return (
    <section className="activity" aria-label="Design patterns at work" aria-live="polite">
      <h3>Patterns at work right now</h3>
      {items.length === 0 && <p className="muted">Start the run to see each pattern act.</p>}
      <ol>
        {items.map(({ e, i, info }) => (
          <li key={`${e.minute}-${i}-${e.message}`}>
            <span className="event__minute">{pad3(e.minute)}</span>
            <span className="activity__chips">
              {info!.ids.map((id) => (
                <span key={id} className="activity__chip">
                  {patterns[id].name}
                </span>
              ))}
            </span>
            <span className="activity__text">{info!.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
