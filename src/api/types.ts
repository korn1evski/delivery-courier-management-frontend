// Shapes returned by the backend (through the API gateway).

export type StrategyType = 'NEAREST' | 'LOWEST_COST' | 'LEAST_LOADED';
export type RoutingMode = 'GRID' | 'MAP_API';
export type RunState = 'CREATED' | 'RUNNING' | 'PAUSED' | 'FINISHED';
export type CommandType = 'START' | 'PAUSE' | 'RESUME' | 'STEP' | 'STOP' | 'SPEED';
export type VehicleType = 'BICYCLE' | 'SCOOTER' | 'CAR';
export type OrderKind = 'FOOD' | 'GROCERY' | 'PARCEL';
export type OrderStatus = 'CREATED' | 'ASSIGNED' | 'PICKED_UP' | 'IN_TRANSIT' | 'DELIVERED' | 'CANCELLED';

export interface Point {
  x: number;
  y: number;
}

export interface RunConfig {
  orderCount?: number;
  courierCount?: number;
  durationMinutes?: number;
  seed?: number;
  gridSize?: number;
  strategy?: StrategyType;
  routingMode?: RoutingMode;
}

export interface RunSummary {
  runId: string;
  strategy: StrategyType;
  state: RunState;
  minute: number;
  totalOrders: number;
  delivered: number;
  cancelled: number;
  inProgress: number;
  averageDeliveryMinutes: number;
  totalCostMdl: number;
  workloadByCourier: Record<string, number>;
  orderEventsSent: number;
  /** Virtual minutes per real-time tick: 1, 2, 4 or 8. */
  speed: number;
}

export interface Courier {
  id: string;
  name: string;
  vehicle: VehicleType;
  position: Point;
  status: 'AVAILABLE' | 'BUSY';
  currentOrderId: string | null;
  completedDeliveries: number;
  totalKm: number;
}

/** Why an order went to its courier (Chain of Responsibility, then Strategy). */
export interface DispatchDecision {
  minute: number;
  strategy: StrategyType;
  steps: { rule: string; before: string[]; passed: string[] }[];
  scoreLabel: string;
  scores: { courierId: string; score: number }[];
  chosenCourierId: string;
}

export interface Order {
  id: string;
  externalId: string;
  type: OrderKind;
  weightKg: number;
  pickup: Point;
  dropoff: Point;
  express: boolean;
  insured: boolean;
  status: OrderStatus;
  courierId: string | null;
  createdAt: number;
  assignedAt: number | null;
  pickedUpAt: number | null;
  deliveredAt: number | null;
  costMdl: number;
  dispatch?: DispatchDecision | null;
}

export interface SimulationEvent {
  minute: number;
  type: string;
  message: string;
}

export interface RunSnapshot {
  id: string;
  comparisonId: string | null;
  seed: number;
  gridSize: number;
  durationMinutes: number;
  routing: string;
  summary: RunSummary;
  couriers: Courier[];
  orders: Order[];
  events: SimulationEvent[];
  commands: string[];
}

export interface PlaceOrderRequest {
  type: OrderKind;
  weightKg: number;
  express: boolean;
  pickup: Point;
  dropoff: Point;
}

export interface ComparisonResult {
  comparisonId: string;
  seed: number;
  orderCount: number;
  courierCount: number;
  runs: RunSummary[];
}

/** Order as stored by order-service: includes pricing (Decorator) and lifecycle rules (State). */
export interface OrderDetails {
  id: string;
  simulationOrderId: string;
  type: OrderKind;
  status: OrderStatus;
  canCancel: boolean;
  maxDeliveryMinutes: number;
  late: boolean;
  deliveryCostMdl: number | null;
  customerPriceMdl: number;
  priceBreakdown: string;
}

export interface OrderHistoryEntry {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  minute: number;
  courierId: string | null;
}

/** Node of a Composite report from statistics-service: a metric (value) or a group (children). */
export interface ReportNode {
  name: string;
  value?: number;
  unit?: string;
  children?: ReportNode[];
}

export interface RunProgress {
  runId: string;
  strategy: StrategyType;
  eventsReceived: number;
}
