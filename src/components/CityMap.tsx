import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import type { Courier, Order, Point, VehicleType } from '../api/types';
import { isActive, orderKindLabel, statusLabel, vehicleColor, vehicleLabel } from '../lib/labels';
import { deliveryLimit, pathD, routeThrough, samePoint } from '../lib/streets';
import { CourierLayer } from './map/CourierLayer';
import { CancelledBadge, DeliveredBadge, StoreGlyph, VehicleGlyph, WaitingCustomer } from './map/Glyphs';

/** What the user is placing on the map: a new order (shop, then customer) or a new courier. */
export type PlacingState =
  | { kind: 'order'; stage: 'pickup' | 'dropoff' | 'details'; pickup?: Point; dropoff?: Point }
  | { kind: 'courier'; stage: 'position'; vehicle: VehicleType };

interface CityMapProps {
  gridSize: number;
  seed: number;
  minute: number;
  couriers: Courier[];
  orders: Order[];
  selectedOrderId?: string | null;
  selectedCourierId?: string | null;
  onSelectOrder?: (orderId: string) => void;
  onSelectCourier?: (courierId: string) => void;
  /** Place-an-order mode: which point the user is choosing. */
  placing?: PlacingState | null;
  onPlacePoint?: (point: Point) => void;
  animationMs?: number;
  /** Small map without labels, pop-ups or hover cards (race view). */
  compact?: boolean;
}

interface HoverPosition {
  x: number;
  y: number;
  flipX: boolean;
  flipY: boolean;
}

type Hover =
  | ({ kind: 'courier'; id: string } & HoverPosition)
  | ({ kind: 'order'; id: string } & HoverPosition)
  | ({ kind: 'pickup'; point: Point } & HoverPosition);

interface Pop {
  key: string;
  at: Point;
  text: string;
  late: boolean;
}

/** Deterministic 0..1 value per block, so parks stay in the same place for a given seed. */
function blockNoise(i: number, j: number, seed: number) {
  const n = Math.sin(i * 127.1 + j * 311.7 + seed * 0.013) * 43758.5453;
  return n - Math.floor(n);
}

const keyOf = (p: Point) => `${p.x},${p.y}`;

export function CityMap({
  gridSize: n,
  seed,
  minute,
  couriers,
  orders,
  selectedOrderId,
  selectedCourierId,
  onSelectOrder,
  onSelectCourier,
  placing,
  onPlacePoint,
  animationMs = 300,
  compact = false,
}: CityMapProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<Hover | null>(null);
  const [pops, setPops] = useState<Pop[]>([]);
  const [cursor, setCursor] = useState<Point | null>(null);
  const previousStatus = useRef(new Map<string, string>());

  // A short pop-up when an order is delivered.
  useEffect(() => {
    const fresh: Pop[] = [];
    for (const o of orders) {
      const before = previousStatus.current.get(o.id);
      if (before && before !== 'DELIVERED' && o.status === 'DELIVERED' && o.deliveredAt !== null) {
        const took = o.deliveredAt - o.createdAt;
        const late = took > deliveryLimit[o.type];
        fresh.push({ key: `${o.id}-${o.deliveredAt}`, at: o.dropoff, text: late ? `Late, ${took} min` : `Delivered in ${took} min`, late });
      }
      previousStatus.current.set(o.id, o.status);
    }
    if (fresh.length) {
      setPops((current) => [...current, ...fresh]);
      const keys = new Set(fresh.map((p) => p.key));
      setTimeout(() => setPops((current) => current.filter((p) => !keys.has(p.key))), 1800);
    }
  }, [orders]);

  useEffect(() => setCursor(null), [placing?.stage]);

  const blocks = useMemo(() => {
    const result: { x: number; y: number; park: boolean }[] = [];
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < n - 1; j++) result.push({ x: i, y: j, park: blockNoise(i, j, seed) < 0.07 });
    }
    return result;
  }, [n, seed]);
  // Streets are thin; every fifth street is a wider avenue.
  const gap = (street: number) => (street % 5 === 0 ? 0.15 : 0.065);

  const pickups = useMemo(() => {
    const seen = new Map<string, Point>();
    for (const o of orders) seen.set(keyOf(o.pickup), o.pickup);
    return [...seen.values()];
  }, [orders]);

  const waitingAt = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of orders) {
      if (o.status === 'CREATED' || o.status === 'ASSIGNED') counts.set(keyOf(o.pickup), (counts.get(keyOf(o.pickup)) ?? 0) + 1);
    }
    return counts;
  }, [orders]);

  const courierById = new Map(couriers.map((c) => [c.id, c]));

  const toGrid = (event: MouseEvent): Point | null => {
    const el = svg.current;
    const matrix = el?.getScreenCTM();
    if (!el || !matrix) return null;
    const pt = el.createSVGPoint();
    pt.x = event.clientX;
    pt.y = event.clientY;
    const p = pt.matrixTransform(matrix.inverse());
    return { x: Math.min(n - 1, Math.max(0, Math.round(p.x))), y: Math.min(n - 1, Math.max(0, Math.round(p.y))) };
  };

  const hoverAt = (event: MouseEvent) => {
    const box = wrap.current?.getBoundingClientRect();
    const x = event.clientX - (box?.left ?? 0);
    const y = event.clientY - (box?.top ?? 0);
    // Open the card towards the middle of the map so it never runs off the edge.
    return { x, y, flipX: x > (box?.width ?? 0) * 0.6, flipY: y > (box?.height ?? 0) * 0.6 };
  };

  const order = placing?.kind === 'order' ? placing : null;
  const hiring = placing?.kind === 'courier' ? placing : null;
  const choosingPickup = order?.stage === 'pickup';
  const choosingDropoff = order?.stage === 'dropoff';
  // Any intersection can be chosen; existing pickup points are highlighted as suggestions.
  const choosingPoint = choosingPickup || choosingDropoff || hiring !== null;
  const draftEnd = order?.dropoff ?? (choosingDropoff ? cursor : null);

  return (
    <div className={`map-wrap${placing ? ' map-wrap--placing' : ''}`} ref={wrap}>
      <svg
        ref={svg}
        className="city-map"
        viewBox={`-0.7 -0.7 ${n + 0.4} ${n + 0.4}`}
        role="img"
        aria-label="City map with couriers, pickup points and customers"
      >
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

        {/* Routes of active orders, along the streets */}
        {orders
          .filter((o) => isActive(o.status) && o.courierId)
          .map((o) => {
            const courier = courierById.get(o.courierId!);
            const stops = !courier
              ? [o.pickup, o.dropoff]
              : o.status === 'ASSIGNED'
                ? [courier.position, o.pickup, o.dropoff]
                : [courier.position, o.dropoff];
            const selected = o.id === selectedOrderId || o.courierId === selectedCourierId;
            const dimmed = Boolean(selectedOrderId || selectedCourierId) && !selected;
            return (
              <path
                key={`route-${o.id}`}
                d={pathD(routeThrough(stops))}
                className={`map-route${selected ? ' map-route--selected' : ''}${dimmed ? ' map-route--dimmed' : ''}`}
                stroke={courier ? vehicleColor[courier.vehicle] : 'var(--ink)'}
              />
            );
          })}

        {/* Preview of the order being placed */}
        {order?.pickup && draftEnd && <path d={pathD(routeThrough([order.pickup, draftEnd]))} className="map-route map-route--draft" />}

        {/* Customers */}
        {orders.map((o) => {
          const selected = o.id === selectedOrderId;
          let glyph;
          if (o.status === 'DELIVERED') {
            glyph = <DeliveredBadge late={(o.deliveredAt ?? 0) - o.createdAt > deliveryLimit[o.type]} />;
          } else if (o.status === 'CANCELLED') {
            glyph = <CancelledBadge />;
          } else {
            glyph = <WaitingCustomer used={(minute - o.createdAt) / deliveryLimit[o.type]} />;
          }
          return (
            <g
              key={`customer-${o.id}`}
              transform={`translate(${o.dropoff.x} ${o.dropoff.y})`}
              className={`map-customer${selected ? ' map-customer--selected' : ''}${isActive(o.status) ? '' : ' map-customer--done'}`}
              onClick={() => !placing && onSelectOrder?.(o.id)}
              onMouseEnter={(e) => setHover({ kind: 'order', id: o.id, ...hoverAt(e) })}
              onMouseLeave={() => setHover(null)}
            >
              {selected && <circle r={0.62} className="map-select-ring" />}
              {glyph}
            </g>
          );
        })}

        {/* Pickup points (restaurants, shops, depots) */}
        {pickups.map((p) => {
          const waiting = waitingAt.get(keyOf(p)) ?? 0;
          const chosen = Boolean(order?.pickup && samePoint(order.pickup, p));
          return (
            <g
              key={`pickup-${keyOf(p)}`}
              transform={`translate(${p.x} ${p.y})`}
              className={`map-pickup${choosingPickup ? ' map-pickup--choosable' : ''}${chosen ? ' map-pickup--chosen' : ''}`}
              onClick={() => choosingPickup && onPlacePoint?.(p)}
              onMouseEnter={(e) => setHover({ kind: 'pickup', point: p, ...hoverAt(e) })}
              onMouseLeave={() => setHover(null)}
            >
              {(choosingPickup || chosen) && <circle r={0.62} className="map-pickup__halo" />}
              <StoreGlyph />
              {waiting > 0 && (
                <g transform="translate(0.36 -0.36)" className="map-count">
                  <circle r={0.22} />
                  <text dy="0.08">{waiting}</text>
                </g>
              )}
            </g>
          );
        })}

        <CourierLayer
          couriers={couriers}
          orders={orders}
          selectedCourierId={selectedCourierId}
          onSelect={(id) => !placing && onSelectCourier?.(id)}
          onHover={(id, e) => setHover(id && e ? { kind: 'courier', id, ...hoverAt(e) } : null)}
          durationMs={animationMs}
          showLabels={!compact}
        />

        {/* Delivery pop-ups */}
        {!compact &&
          pops.map((p) => (
          <text key={p.key} x={p.at.x} y={p.at.y - 0.6} className={`map-pop${p.late ? ' map-pop--late' : ''}`}>
            {p.text}
          </text>
          ))}

        {/* Pickup point being chosen */}
        {choosingPickup && cursor && (
          <g transform={`translate(${cursor.x} ${cursor.y})`} className="map-ghost">
            <StoreGlyph />
          </g>
        )}

        {/* Courier being hired */}
        {hiring && cursor && (
          <g transform={`translate(${cursor.x} ${cursor.y})`} className="map-ghost">
            <VehicleGlyph vehicle={hiring.vehicle} />
          </g>
        )}

        {/* Customer being placed */}
        {draftEnd && order && (
          <g transform={`translate(${draftEnd.x} ${draftEnd.y})`} className={`map-ghost${order.dropoff ? ' map-ghost--set' : ''}`}>
            <WaitingCustomer used={0} />
          </g>
        )}

        {choosingPoint && (
          <rect
            x={-0.7}
            y={-0.7}
            width={n + 0.4}
            height={n + 0.4}
            className="map-catcher"
            onMouseMove={(e) => setCursor(toGrid(e))}
            onMouseLeave={() => setCursor(null)}
            onClick={(e) => {
              const p = toGrid(e);
              if (p) onPlacePoint?.(p);
            }}
          />
        )}
      </svg>

      {hover && !placing && !compact && <MapTooltip hover={hover} orders={orders} couriers={couriers} minute={minute} />}
    </div>
  );
}

function MapTooltip({ hover, orders, couriers, minute }: { hover: Hover; orders: Order[]; couriers: Courier[]; minute: number }) {
  let title = '';
  let lines: string[] = [];
  if (hover.kind === 'courier') {
    const c = couriers.find((x) => x.id === hover.id);
    if (!c) return null;
    title = `${c.id} ${c.name}`;
    const order = orders.find((o) => o.id === c.currentOrderId);
    lines = [
      vehicleLabel[c.vehicle],
      c.status === 'BUSY' && order ? `${order.status === 'ASSIGNED' ? 'Going to pick up' : 'Delivering'} ${order.id}` : 'Available',
      `${c.completedDeliveries} ${c.completedDeliveries === 1 ? 'delivery' : 'deliveries'}, ${c.totalKm.toFixed(1)} km`,
    ];
  } else if (hover.kind === 'order') {
    const o = orders.find((x) => x.id === hover.id);
    if (!o) return null;
    title = `Customer of order ${o.id}`;
    const limit = deliveryLimit[o.type];
    const waited = (o.deliveredAt ?? minute) - o.createdAt;
    lines = [
      `${orderKindLabel[o.type]}, ${o.weightKg} kg${o.express ? ', express' : ''}`,
      statusLabel[o.status] + (o.courierId ? `, courier ${o.courierId}` : ''),
      o.status === 'DELIVERED'
        ? `Took ${waited} of ${limit} min${waited > limit ? ' (late)' : ''}`
        : o.status === 'CANCELLED'
          ? 'Cancelled'
          : `Waiting ${waited} of ${limit} min`,
    ];
  } else {
    const here = orders.filter((o) => samePoint(o.pickup, hover.point));
    const waiting = here.filter((o) => o.status === 'CREATED' || o.status === 'ASSIGNED').length;
    title = 'Pickup point';
    lines = [`${here.length} ${here.length === 1 ? 'order' : 'orders'} from here`, `${waiting} waiting to be picked up`];
  }
  return (
    <div
      className={`map-tooltip${hover.flipX ? ' map-tooltip--left' : ''}${hover.flipY ? ' map-tooltip--up' : ''}`}
      style={{ left: hover.x, top: hover.y }}
      role="status"
    >
      <strong>{title}</strong>
      {lines.map((l) => (
        <span key={l}>{l}</span>
      ))}
    </div>
  );
}
