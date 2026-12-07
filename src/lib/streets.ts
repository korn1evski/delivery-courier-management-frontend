import type { OrderKind, Point } from '../api/types';

// Street geometry, matching the backend's Courier.moveTowards: couriers are always on a street
// (a whole x or a whole y) and never cut across a block.

const EPS = 1e-9;
const isWhole = (v: number) => Math.abs(v - Math.round(v)) < EPS;
const same = (a: number, b: number) => Math.abs(a - b) < EPS;
const toward = (from: number, to: number) => (to > from ? Math.ceil(from) : Math.floor(from));

export const samePoint = (a: Point, b: Point) => same(a.x, b.x) && same(a.y, b.y);

/** Next corner on the street route from p to t (same rule as the backend). */
function nextWaypoint(p: Point, t: Point): Point {
  const pxStreet = isWhole(p.x);
  const pyStreet = isWhole(p.y);
  if ((pyStreet && same(p.y, t.y)) || (pxStreet && same(p.x, t.x))) return t;
  if (!pyStreet) return { x: p.x, y: toward(p.y, t.y) };
  if (!pxStreet) return { x: isWhole(t.x) ? t.x : toward(p.x, t.x), y: p.y };
  return isWhole(t.x) ? { x: t.x, y: p.y } : { x: p.x, y: t.y };
}

/** Corners of the street route from a to b, both ends included. */
export function streetRoute(a: Point, b: Point): Point[] {
  const points: Point[] = [a];
  let current = a;
  for (let guard = 0; guard < 8 && !samePoint(current, b); guard++) {
    current = nextWaypoint(current, b);
    points.push(current);
  }
  return points;
}

/** Street route through several stops (courier → pickup → customer). */
export function routeThrough(stops: Point[]): Point[] {
  const points: Point[] = [];
  for (let i = 1; i < stops.length; i++) {
    const leg = streetRoute(stops[i - 1], stops[i]);
    points.push(...(i === 1 ? leg : leg.slice(1)));
  }
  return points.length ? points : stops.slice(0, 1);
}

export const pathD = (points: Point[]) =>
  points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

export function polylineLength(points: Point[]) {
  let length = 0;
  for (let i = 1; i < points.length; i++) {
    length += Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].y - points[i - 1].y);
  }
  return length;
}

/** Point at fraction t (0..1) of the way along a polyline. */
export function pointAlong(points: Point[], t: number): Point {
  if (points.length === 1) return points[0];
  const total = polylineLength(points);
  if (total === 0) return points[points.length - 1];
  let remaining = Math.min(1, Math.max(0, t)) * total;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const segment = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
    if (remaining <= segment) {
      const r = segment === 0 ? 1 : remaining / segment;
      return { x: a.x + (b.x - a.x) * r, y: a.y + (b.y - a.y) * r };
    }
    remaining -= segment;
  }
  return points[points.length - 1];
}

/** Corners of a polyline already passed at fraction t, followed by the position at t. */
export function travelled(points: Point[], t: number): Point[] {
  const total = polylineLength(points);
  const result: Point[] = [];
  let length = 0;
  for (let i = 1; i < points.length - 1; i++) {
    length += Math.abs(points[i].x - points[i - 1].x) + Math.abs(points[i].y - points[i - 1].y);
    if (length <= t * total) result.push(points[i]);
  }
  result.push(pointAlong(points, t));
  return result;
}

/** Keeps only the last `maxLength` cells of a polyline (for courier trails). */
export function tail(points: Point[], maxLength: number): Point[] {
  const result: Point[] = [points[points.length - 1]];
  let remaining = maxLength;
  for (let i = points.length - 1; i > 0 && remaining > 0; i--) {
    const a = points[i - 1];
    const b = points[i];
    const segment = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
    if (segment <= remaining) {
      result.unshift(a);
      remaining -= segment;
    } else {
      const r = remaining / segment;
      result.unshift({ x: b.x + (a.x - b.x) * r, y: b.y + (a.y - b.y) * r });
      remaining = 0;
    }
  }
  return result;
}

/**
 * Delivery-time limit per order type, in virtual minutes. Mirrors the order types in
 * order-service (FoodOrder, GroceryOrder, ParcelOrder), which remain the source of truth.
 */
export const deliveryLimit: Record<OrderKind, number> = {
  FOOD: 45,
  GROCERY: 90,
  PARCEL: 240,
};
