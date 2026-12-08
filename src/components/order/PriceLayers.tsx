import type { ReactNode } from 'react';
import { mdl } from '../../lib/labels';

/**
 * The customer price as nested layers: the base price inside, each extra wrapped around it
 * (the Decorator chain built by order-service). The breakdown text comes from order-service.
 */
export function PriceLayers({ breakdown, total }: { breakdown: string; total: number }) {
  const lines = breakdown.split('; ').filter(Boolean);
  if (lines.length === 0) return null;
  const [base, ...extras] = lines;

  let content: ReactNode = (
    <div className="price-layer price-layer--base">
      <span className="price-layer__name">Base price</span>
      <span className="price-layer__text">{base.replace(/^Base \w+: /, '')}</span>
    </div>
  );
  extras.forEach((line, i) => {
    const [name, amount] = line.split(': ');
    content = (
      <div className={`price-layer price-layer--${(i % 3) + 1}`}>
        <span className="price-layer__head">
          <span className="price-layer__name">{name}</span>
          <span className="price-layer__amount">{amount}</span>
        </span>
        {content}
      </div>
    );
  });

  return (
    <div className="price-layers">
      {content}
      <p className="price-total">{mdl(total)}</p>
      <p className="muted">
        {extras.length === 0
          ? 'No extras: just the base price.'
          : `${extras.length} ${extras.length === 1 ? 'extra wraps' : 'extras wrap'} the base price, each adding its own charge.`}
      </p>
    </div>
  );
}
