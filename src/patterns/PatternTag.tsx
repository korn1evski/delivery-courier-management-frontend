import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { patterns, type PatternId } from './patterns';

/** Whether the design patterns view is switched on. */
export const PatternLensContext = createContext(false);

/** The pattern the user asked to be shown ("Show me" on the How it works page). */
export const SpotlightContext = createContext<PatternId | null>(null);

/** Steps of a pattern drawn as a small flow: box → box → box. */
export function PatternFlow({ steps }: { steps: string[] }) {
  return (
    <ol className="pattern-flow" aria-label="How it flows">
      {steps.map((step, i) => (
        <li key={`${i}-${step}`}>{step}</li>
      ))}
    </ol>
  );
}

/**
 * A small tag naming the design pattern behind a part of the interface. Hidden unless the
 * patterns view is on. Click it for a plain explanation, an analogy and where it is in the code.
 */
export function PatternTag({ id, align = 'left' }: { id: PatternId; align?: 'left' | 'right' }) {
  const on = useContext(PatternLensContext);
  const spotlight = useContext(SpotlightContext);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const spotlit = spotlight === id;

  useEffect(() => {
    if (spotlit && ref.current) ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [spotlit, on]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (!on) return null;
  const p = patterns[id];
  return (
    <span className="pattern-tag-wrap" ref={ref}>
      <button
        type="button"
        className={`pattern-tag${open ? ' is-open' : ''}${spotlit ? ' is-spotlit' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        aria-expanded={open}
        title={`${p.name}: ${p.simple}`}
      >
        {p.name}
      </button>
      {open && (
        <span className={`pattern-card pattern-card--${align}`} role="dialog" aria-label={p.name}>
          <span className="pattern-card__title">
            {p.name}
            <span className="pattern-card__category">{p.category} pattern</span>
          </span>
          <span className="pattern-card__simple">{p.simple}</span>
          <span className="pattern-card__analogy">Like {p.analogy.charAt(0).toLowerCase() + p.analogy.slice(1)}</span>
          <span className="pattern-card__label">Here</span>
          <span className="pattern-card__here">{p.here}</span>
          <PatternFlow steps={p.flow} />
          <span className="pattern-card__label">Problem it solves</span>
          <span>{p.problem}</span>
          <span className="pattern-card__label">In the code</span>
          <span className="pattern-card__code">
            {p.service}
            <br />
            {p.code}
          </span>
        </span>
      )}
    </span>
  );
}
