import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { Courier, Order, Point } from '../../api/types';
import { vehicleColor } from '../../lib/labels';
import { pathD, pointAlong, samePoint, streetRoute, tail, travelled } from '../../lib/streets';
import { PackageBadge, VehicleGlyph } from './Glyphs';

interface CourierLayerProps {
  couriers: Courier[];
  orders: Order[];
  selectedCourierId?: string | null;
  onSelect?: (courierId: string) => void;
  onHover?: (courierId: string | null, event?: MouseEvent) => void;
  /** How long one update is animated, in ms (the backend's tick interval). */
  durationMs?: number;
  showTrails?: boolean;
  showLabels?: boolean;
}

interface Track {
  /** Corners already driven through, oldest first. */
  history: Point[];
  /** Route being animated for the current update. */
  path: Point[];
}

const TRAIL_CELLS = 3;
const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Couriers drawn on the map. Between two snapshots each courier is animated along the street
 * route from where it was to where it is now, so it turns corners instead of cutting across blocks.
 */
export function CourierLayer({
  couriers,
  orders,
  selectedCourierId,
  onSelect,
  onHover,
  durationMs = 300,
  showTrails = true,
  showLabels = true,
}: CourierLayerProps) {
  const tracks = useRef(new Map<string, Track>());
  const progress = useRef(1);
  const [, setFrame] = useState(0);

  useEffect(() => {
    for (const courier of couriers) {
      const track = tracks.current.get(courier.id);
      if (!track) {
        tracks.current.set(courier.id, { history: [courier.position], path: [courier.position] });
        continue;
      }
      // Keep the part of the previous route already driven (corners included, so the trail
      // never cuts across a block), then start the new route from where the courier is shown.
      const driven = travelled(track.path, progress.current);
      const history = [...track.history];
      for (const p of driven) {
        if (!samePoint(history[history.length - 1], p)) history.push(p);
      }
      track.history = history.slice(-30);
      track.path = streetRoute(driven[driven.length - 1], courier.position);
    }

    const duration = reducedMotion() ? 0 : durationMs;
    const start = performance.now();
    progress.current = duration === 0 ? 1 : 0;
    let frame = 0;
    const step = (now: number) => {
      progress.current = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
      setFrame((f) => f + 1);
      if (progress.current < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [couriers, durationMs]);

  const carrying = new Set(
    orders.filter((o) => o.status === 'PICKED_UP' || o.status === 'IN_TRANSIT').map((o) => o.courierId),
  );

  return (
    <g>
      {showTrails &&
        couriers.map((c) => {
          const track = tracks.current.get(c.id);
          if (!track) return null;
          const points = tail([...track.history, ...travelled(track.path, progress.current)], TRAIL_CELLS);
          if (points.length < 2) return null;
          return <path key={`trail-${c.id}`} d={pathD(points)} className="map-trail" stroke={vehicleColor[c.vehicle]} />;
        })}

      {couriers.map((c) => {
        const track = tracks.current.get(c.id);
        const p = track ? pointAlong(track.path, progress.current) : c.position;
        const selected = c.id === selectedCourierId;
        return (
          <g
            key={c.id}
            transform={`translate(${p.x} ${p.y})`}
            className={`map-courier${selected ? ' map-courier--selected' : ''}`}
            onClick={() => onSelect?.(c.id)}
            onMouseEnter={(e) => onHover?.(c.id, e)}
            onMouseLeave={() => onHover?.(null)}
          >
            {selected && <circle r={0.66} className="map-courier-halo" />}
            <VehicleGlyph vehicle={c.vehicle} idle={c.status === 'AVAILABLE'} />
            {carrying.has(c.id) && <PackageBadge />}
            {showLabels && (
              <text y={-0.6} className="map-courier-label">
                {c.id}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}
