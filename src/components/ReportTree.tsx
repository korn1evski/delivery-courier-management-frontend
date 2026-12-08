import type { ReportNode, StrategyType } from '../api/types';
import { strategyLabel } from '../lib/labels';

/** Replaces strategy codes (e.g. LEAST_LOADED) in node names with readable labels. */
const readable = (name: string) =>
  name.replace(/\b(NEAREST|LOWEST_COST|LEAST_LOADED)\b/g, (code) => strategyLabel[code as StrategyType]);

function formatValue(node: ReportNode) {
  const value = node.value ?? 0;
  // Money always gets two decimals so a column of amounts lines up.
  const decimals = node.unit === 'MDL' ? 2 : Number.isInteger(value) ? 0 : 2;
  const text = value.toFixed(decimals);
  return node.unit ? `${text} ${node.unit}` : text;
}

function Node({ node, depth }: { node: ReportNode; depth: number }) {
  if (!node.children) {
    return (
      <li className="report__metric">
        <span>{readable(node.name)}</span>
        <span className="report__value">{formatValue(node)}</span>
      </li>
    );
  }
  return (
    <li className="report__group">
      <details open={depth < 2}>
        <summary>{readable(node.name)}</summary>
        <ul>
          {node.children.map((child) => (
            <Node key={child.name} node={child} depth={depth + 1} />
          ))}
        </ul>
      </details>
    </li>
  );
}

/**
 * Renders the report tree from statistics-service. Groups and single metrics are handled by the
 * same recursive component, mirroring the Composite pattern on the backend.
 */
export function ReportTree({ report }: { report: ReportNode }) {
  return (
    <ul className="report">
      {(report.children ?? []).map((child) => (
        <Node key={child.name} node={child} depth={0} />
      ))}
    </ul>
  );
}
