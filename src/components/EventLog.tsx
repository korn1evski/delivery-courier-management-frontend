import type { SimulationEvent } from '../api/types';
import { pad3 } from '../lib/labels';

const kindOf = (type: string) => {
  if (type === 'ORDER_DELIVERED') return 'delivered';
  if (type === 'ORDER_CANCELLED' || type === 'ORDER_REJECTED' || type === 'CANCEL_REJECTED' || type === 'ERROR') return 'problem';
  if (type === 'RUN') return 'run';
  return 'default';
};

/** Most recent simulation events first. */
export function EventLog({ events }: { events: SimulationEvent[] }) {
  const recent = [...events].reverse().slice(0, 60);
  if (recent.length === 0) {
    return <p className="empty">Events appear here once the run starts.</p>;
  }
  return (
    <ol className="event-log" aria-live="polite">
      {recent.map((e, i) => (
        <li key={`${e.minute}-${i}-${e.message}`} className={`event event--${kindOf(e.type)}`}>
          <span className="event__minute">{pad3(e.minute)}</span>
          <span className="event__message">{e.message}</span>
        </li>
      ))}
    </ol>
  );
}
