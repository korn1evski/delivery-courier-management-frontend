import type {
  CommandType,
  ComparisonResult,
  OrderDetails,
  OrderHistoryEntry,
  PlaceOrderRequest,
  Point,
  ReportNode,
  RunConfig,
  RunProgress,
  RunSnapshot,
  RunSummary,
  StrategyType,
  VehicleType,
} from './types';

/** Error with the message the backend sent (Spring ProblemDetail "detail"). */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    throw new ApiError('The backend is not reachable. Start it with "docker compose up" and try again.', 0);
  }
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const problem = (await response.json()) as { detail?: string };
      if (problem.detail) message = problem.detail;
    } catch {
      // Body was not JSON; keep the generic message.
    }
    throw new ApiError(message, response.status);
  }
  return (await response.json()) as T;
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) });

export const api = {
  createRun: (config: RunConfig) => post<RunSnapshot>('/api/simulations', config),
  listRuns: () => request<RunSummary[]>('/api/simulations'),
  getRun: (runId: string) => request<RunSnapshot>(`/api/simulations/${runId}`),
  command: (runId: string, type: CommandType, minutes?: number, speed?: number) =>
    post<RunSnapshot>(`/api/simulations/${runId}/commands`, { type, minutes, speed }),
  placeOrder: (runId: string, order: PlaceOrderRequest) => post<RunSnapshot>(`/api/simulations/${runId}/orders`, order),
  hireCourier: (runId: string, vehicle: VehicleType, position: Point) =>
    post<RunSnapshot>(`/api/simulations/${runId}/couriers`, { vehicle, position }),
  cancelOrder: (runId: string, orderId: string) =>
    post<{ orderId: string; accepted: boolean }>(`/api/simulations/${runId}/orders/${orderId}/cancel`),
  compare: (config: RunConfig, strategies?: StrategyType[]) =>
    post<ComparisonResult>('/api/simulations/comparisons', { config, strategies }),
  runStreamUrl: (runId: string) => `/api/simulations/${runId}/stream`,

  orderDetails: (externalId: string) => request<OrderDetails>(`/api/orders/${externalId}`),
  orderHistory: (externalId: string) => request<OrderHistoryEntry[]>(`/api/orders/${externalId}/history`),

  comparisonReport: (comparisonId: string) => request<ReportNode>(`/api/statistics/comparisons/${comparisonId}`),
  comparisonProgress: (comparisonId: string) =>
    request<RunProgress[]>(`/api/statistics/comparisons/${comparisonId}/progress`),
};
