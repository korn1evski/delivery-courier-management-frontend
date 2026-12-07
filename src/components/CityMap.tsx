import { useMemo, useRef } from 'react';
import type { Courier, Order, Point, VehicleType } from '../api/types';
import { isActive, orderKindLabel, statusLabel, vehicleColor, vehicleLabel } from '../lib/labels';

interface CityMapProps {
  gridSize: number;
  seed: number;
  couriers: Courier[];
  orders: Order[];
  selectedOrderId?: string | null;
  selectedCourierId?: string | null;
  onSelectOrder?: (orderId: string) => void;
  onSelectCourier?: (courierId: string) => void;
  /** Smaller markers and no labels, for the comparison view. */
  compact?: boolean;
}

const TRAIL_LENGTH = 10;

/** Deterministic 0..1 value per block, so parks stay in the same place for a given seed. */
function blockNoise(i: number, j: number, seed: number) {
  const n = Math.sin(i * 127.1 + j * 311.7 + seed * 0.013) * 43758.5453;
  return n - Math.floor(n);
}

/** Street route used by the simulation: along x first, then along y. */
function streetPath(points: Point[]): string {
  if (points.length === 0) return '';
  const parts = [`M ${points[0].x} ${points[0].y}`];
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const to = points[i];
    parts.push(`L ${to.x} ${from.y}`, `L ${to.x} ${to.y}`);
  }
  return parts.join(' ');
}

function routeFor(order: Order, courier: Courier | undefined): Point[] {
  if (!courier) return [order.pickup, order.dropoff];
  if (order.status === 'ASSIGNED') return [courier.position, order.pickup, order.dropoff];
  return [courier.position, order.dropoff];
}

function CourierShape({ vehicle, size }: { vehicle: VehicleType; size: number }) {
  const fill = vehicleColor[vehicle];
  const common = { fill, stroke: '#fff', strokeWidth: size * 0.22 };
  if (vehicle === 'BICYCLE') return <circle r={size} {...common} />;
  if (vehicle === 'SCOOTER') {
    const s = size * 1.4;
    return <rect x={-s / 2} y={-s / 2} width={s} height={s} transform="rotate(45)" rx={size * 0.15} {...common} />;
  }
  const w = size * 2.1;
  const h = size * 1.5;
  return <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={size * 0.35} {...common} />;
}

export function CityMap({
  gridSize,
  seed,
  couriers,
  orders,
  selectedOrderId,
  selectedCourierId,
  onSelectOrder,
  onSelectCourier,
  compact = false,
}: CityMapProps) {
  const n = gridSize;
  const trails = useRef(new Map<string, Point[]>());

  // Remember recent positions of each courier to draw a short fading trail.
  for (const courier of couriers) {
    const trail = trails.current.get(courier.id) ?? [];
    const last = trail[trail.length - 1];
    if (!last || last.x !== courier.position.x || last.y !== courier.position.y) {
      trail.push(courier.position);
      if (trail.length > TRAIL_LENGTH) trail.shift();
      trails.current.set(courier.id, trail);
    }
  }

  const blocks = useMemo(() => {
    const result: { x: number; y: number; park: boolean }[] = [];
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < n - 1; j++) {
        result.push({ x: i, y: j, park: blockNoise(i, j, seed) < 0.07 });
      }
    }
    return result;
  }, [n, seed]);

  const pickupPoints = useMemo(() => {
    const seen = new Map<string, Point>();
    for (const order of orders) seen.set(`${order.pickup.x},${order.pickup.y}`, order.pickup);
    return [...seen.values()];
  }, [orders]);

  const courierById = new Map(couriers.map((c) => [c.id, c]));
  const activeWithCourier = orders.filter((o) => isActive(o.status) && o.courierId);
  const markerSize = compact ? 0.32 : 0.34;
  // Streets are thin; every fifth street is a wider avenue.
  const gap = (street: number) => (street % 5 === 0 ? 0.15 : 0.065);
  const extent = `${-0.7} ${-0.7} ${n + 0.4} ${n + 0.4}`;

  return (
    <svg className="city-map" viewBox={extent} role="img" aria-label="City map with couriers and orders">
      <rect x={-0.7} y={-0.7} width={n + 0.4} height={n + 0.4} className="map-street" />

      {blocks.map((b) => (
        <rect
          key={`${b.x}-${b.y}`}
          x={b.x + gap(b.x)}
          y={b.y + gap(b.y)}
          width={1 - gap(b.x) - gap(b.x + 1)}
          height={1 - gap(b.y) - gap(b.y + 1)}
          rx={0.06}
          className={b.park ? 'map-park' : 'map-block'}
        />
      ))}

      {/* Routes of orders that have a courier */}
      {activeWithCourier.map((order) => {
        const courier = courierById.get(order.courierId!);
        const selected = order.id === selectedOrderId || order.courierId === selectedCourierId;
        return (
          <path
            key={`route-${order.id}`}
            d={streetPath(routeFor(order, courier))}
            className={selected ? 'map-route map-route--selected' : 'map-route'}
            stroke={courier ? vehicleColor[courier.vehicle] : 'var(--ink)'}
          />
        );
      })}

      {/* Trails */}
      {!compact &&
        couriers.map((c) => {
          const trail = trails.current.get(c.id) ?? [];
          if (trail.length < 2) return null;
          return (
            <polyline
              key={`trail-${c.id}`}
              points={trail.map((p) => `${p.x},${p.y}`).join(' ')}
              className="map-trail"
              stroke={vehicleColor[c.vehicle]}
            />
          );
        })}

      {/* Pickup points (restaurants, shops, depots) */}
      {pickupPoints.map((p) => (
        <g key={`pickup-${p.x}-${p.y}`} transform={`translate(${p.x} ${p.y})`} className="map-pickup">
          <rect x={-0.3} y={-0.3} width={0.6} height={0.6} rx={0.12} />
          <path d="M -0.14 -0.02 L 0.14 -0.02 L 0.1 0.14 L -0.1 0.14 Z M -0.08 -0.02 L -0.08 -0.12 L 0.08 -0.12 L 0.08 -0.02" />
        </g>
      ))}

      {/* Drop-off points */}
      {orders.map((order) => {
        const selected = order.id === selectedOrderId;
        const { x, y } = order.dropoff;
        if (order.status === 'DELIVERED') {
          return (
            <path
              key={`drop-${order.id}`}
              d={`M ${x - 0.15} ${y} L ${x - 0.04} ${y + 0.12} L ${x + 0.17} ${y - 0.13}`}
              className={selected ? 'map-delivered map-delivered--selected' : 'map-delivered'}
              onClick={() => onSelectOrder?.(order.id)}
            />
          );
        }
        if (order.status === 'CANCELLED') {
          return (
            <path
              key={`drop-${order.id}`}
              d={`M ${x - 0.12} ${y - 0.12} L ${x + 0.12} ${y + 0.12} M ${x + 0.12} ${y - 0.12} L ${x - 0.12} ${y + 0.12}`}
              className="map-cancelled"
              onClick={() => onSelectOrder?.(order.id)}
            />
          );
        }
        return (
          <g
            key={`drop-${order.id}`}
            transform={`translate(${x} ${y})`}
            className={`map-dropoff${selected ? ' map-dropoff--selected' : ''}${order.status === 'CREATED' ? ' map-dropoff--waiting' : ''}`}
            onClick={() => onSelectOrder?.(order.id)}
          >
            <circle r={0.27} />
            <title>{`${order.id} · ${orderKindLabel[order.type]} · ${statusLabel[order.status]}`}</title>
          </g>
        );
      })}

      {/* Couriers */}
      {couriers.map((c) => {
        const selected = c.id === selectedCourierId;
        return (
          <g
            key={c.id}
            className={`map-courier${c.status === 'AVAILABLE' ? ' map-courier--idle' : ''}${selected ? ' map-courier--selected' : ''}`}
            style={{ transform: `translate(${c.position.x}px, ${c.position.y}px)` }}
            onClick={() => onSelectCourier?.(c.id)}
          >
            {selected && <circle r={markerSize * 2.1} className="map-courier-halo" />}
            <CourierShape vehicle={c.vehicle} size={markerSize} />
            {!compact && (
              <text y={-markerSize * 1.9} className="map-courier-label">
                {c.id}
              </text>
            )}
            <title>{`${c.name} (${vehicleLabel[c.vehicle]}) · ${c.status === 'BUSY' ? `delivering ${c.currentOrderId}` : 'available'}`}</title>
          </g>
        );
      })}
    </svg>
  );
}
