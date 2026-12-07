import type { OrderKind, OrderStatus, RunState, StrategyType, VehicleType } from '../api/types';

export const strategyLabel: Record<StrategyType, string> = {
  NEAREST: 'Nearest courier',
  LOWEST_COST: 'Lowest cost',
  LEAST_LOADED: 'Least loaded',
};

export const strategyDescription: Record<StrategyType, string> = {
  NEAREST: 'Sends the available courier closest to the pickup point.',
  LOWEST_COST: 'Sends the courier with the cheapest estimated delivery.',
  LEAST_LOADED: 'Sends the courier with the fewest deliveries so far.',
};

export const strategyColor: Record<StrategyType, string> = {
  NEAREST: 'var(--strategy-nearest)',
  LOWEST_COST: 'var(--strategy-cost)',
  LEAST_LOADED: 'var(--strategy-load)',
};

export const vehicleLabel: Record<VehicleType, string> = {
  BICYCLE: 'Bicycle',
  SCOOTER: 'Scooter',
  CAR: 'Car',
};

export const vehicleColor: Record<VehicleType, string> = {
  BICYCLE: 'var(--bicycle)',
  SCOOTER: 'var(--scooter)',
  CAR: 'var(--car)',
};

export const orderKindLabel: Record<OrderKind, string> = {
  FOOD: 'Food',
  GROCERY: 'Grocery',
  PARCEL: 'Parcel',
};

export const statusLabel: Record<OrderStatus, string> = {
  CREATED: 'Waiting',
  ASSIGNED: 'Assigned',
  PICKED_UP: 'Picked up',
  IN_TRANSIT: 'In transit',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export const runStateLabel: Record<RunState, string> = {
  CREATED: 'Ready',
  RUNNING: 'Running',
  PAUSED: 'Paused',
  FINISHED: 'Finished',
};

export const isActive = (status: OrderStatus) => status !== 'DELIVERED' && status !== 'CANCELLED';

export const mdl = (value: number) =>
  `${value.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} MDL`;

export const minutes = (value: number) => `${Math.round(value * 10) / 10} min`;

export const pad3 = (value: number) => String(value).padStart(3, '0');
