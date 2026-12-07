import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { patterns, type PatternId } from './patterns';

/** Whether the "Patterns" view is switched on. */
export const PatternLensContext = createContext(false);

/**
 * A small tag naming the design pattern behind a part of the interface. Hidden unless the
 * Patterns view is on. Click it to see where the pattern is in the code and what it solves.
 */
export function PatternTag({ id, align = 'left' }: { id: PatternId; align?: 'left' | 'right' }) {
  const on = useContext(PatternLensContext);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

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
        className={`pattern-tag${open ? ' is-open' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        aria-expanded={open}
      >
        {p.name}
      </button>
      {open && (
        <span className={`pattern-card pattern-card--${align}`} role="dialog" aria-label={p.name}>
          <span className="pattern-card__title">
            {p.name}
            <span className="pattern-card__category">{p.category}</span>
          </span>
          <span className="pattern-card__here">{p.here}</span>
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
