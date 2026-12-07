import { useState } from 'react';
import { api } from '../api/client';
import type { CommandType, PlaceOrderRequest, Point, RunConfig, RunSnapshot } from '../api/types';
import { CityMap, type PlacingState } from '../components/CityMap';
import { PlaceOrderPanel } from '../components/PlaceOrderPanel';
import { CourierList } from '../components/CourierList';
import { EventLog } from '../components/EventLog';
import { MapLegend } from '../components/MapLegend';
import { MetricsStrip } from '../components/MetricsStrip';
import { OrderDetail } from '../components/OrderDetail';
import { OrderList } from '../components/OrderList';
import { RunControls } from '../components/RunControls';
import { SetupForm, defaultConfig } from '../components/SetupForm';
import { useRunStream } from '../hooks/useRunStream';

type Tab = 'orders' | 'couriers' | 'log';

export function RunView() {
  const [created, setCreated] = useState<RunSnapshot | null>(null);
  const { snapshot, setSnapshot, status } = useRunStream(created?.id ?? null, created);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('orders');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedCourierId, setSelectedCourierId] = useState<string | null>(null);
  const [placing, setPlacing] = useState<PlacingState | null>(null);
  const [placeError, setPlaceError] = useState<string | null>(null);

  const run = async <T,>(action: () => Promise<T>): Promise<T | undefined> => {
    setBusy(true);
    setError(null);
    try {
      return await action();
    } catch (e) {
      setError((e as Error).message);
      return undefined;
    } finally {
      setBusy(false);
    }
  };

  const createRun = (config: RunConfig) =>
    run(async () => {
      const next = await api.createRun(config);
      setSelectedOrderId(null);
      setSelectedCourierId(null);
      setTab('orders');
      setPlacing(null);
      setCreated(next);
    });

  const sendCommand = (type: CommandType, minutes?: number, speed?: number) =>
    snapshot && run(async () => setSnapshot(await api.command(snapshot.id, type, minutes, speed)));

  const togglePlacing = () => {
    setPlaceError(null);
    setPlacing((current) => (current ? null : { stage: 'pickup' }));
    setSelectedOrderId(null);
    setSelectedCourierId(null);
  };

  const pickPoint = (point: Point) => {
    setPlaceError(null);
    setPlacing((current) => {
      if (!current) return current;
      if (current.stage === 'pickup') return { stage: 'dropoff', pickup: point };
      if (current.stage === 'dropoff') {
        if (current.pickup && current.pickup.x === point.x && current.pickup.y === point.y) {
          setPlaceError('The customer must be somewhere else than the shop.');
          return current;
        }
        return { ...current, stage: 'details', dropoff: point };
      }
      return current;
    });
  };

  const submitOrder = async (order: PlaceOrderRequest) => {
    if (!snapshot) return;
    setBusy(true);
    setPlaceError(null);
    try {
      const next = await api.placeOrder(snapshot.id, order);
      setSnapshot(next);
      const placed = next.orders[next.orders.length - 1];
      setPlacing(null);
      if (placed) setSelectedOrderId(placed.id);
      setTab('orders');
    } catch (e) {
      // For example order-service refusing a 7 kg food order (Factory Method rules).
      setPlaceError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const cancelOrder = async (orderId: string) => {
    if (!snapshot) return false;
    const result = await run(() => api.cancelOrder(snapshot.id, orderId));
    return result?.accepted ?? false;
  };

  const selectOrder = (orderId: string) => {
    setSelectedOrderId((current) => (current === orderId ? null : orderId));
    setSelectedCourierId(null);
  };

  const selectCourier = (courierId: string) => {
    setSelectedCourierId((current) => (current === courierId ? null : courierId));
    setSelectedOrderId(null);
    setTab('couriers');
  };

  const selectedOrder = snapshot?.orders.find((o) => o.id === selectedOrderId);

  return (
    <div className="run-view">
      <section className="stage" aria-label="City">
        {snapshot ? (
          <RunControls
            snapshot={snapshot}
            busy={busy}
            onCommand={sendCommand}
            onNewRun={() => setCreated(null)}
            placing={placing !== null}
            onPlaceOrder={togglePlacing}
          />
        ) : (
          <div className="stage__intro">
            <h1>Run the city</h1>
            <p>
              Choose how many orders and couriers to simulate, pick a dispatch strategy and watch every order go from
              created to delivered.
            </p>
          </div>
        )}

        <div className={`map-frame${snapshot ? '' : ' map-frame--empty'}`}>
          <CityMap
            gridSize={snapshot?.gridSize ?? 20}
            seed={snapshot?.seed ?? defaultConfig.seed}
            minute={snapshot?.summary.minute ?? 0}
            placing={placing}
            onPlacePoint={pickPoint}
            couriers={snapshot?.couriers ?? []}
            orders={snapshot?.orders ?? []}
            selectedOrderId={selectedOrderId}
            selectedCourierId={selectedCourierId}
            onSelectOrder={(id) => {
              selectOrder(id);
              setTab('orders');
            }}
            onSelectCourier={selectCourier}
          />
        </div>

        <div className="stage__footer">
          <MapLegend />
          {snapshot && (
            <span className={`stream-status stream-status--${status}`}>
              {status === 'live' && 'Live'}
              {status === 'connecting' && 'Connecting…'}
              {status === 'closed' && 'Run finished'}
              {status === 'error' && 'Live updates lost — refresh the page'}
            </span>
          )}
        </div>
      </section>

      <aside className="panel" aria-label={snapshot ? 'Run details' : 'New run'}>
        {error && (
          <p className="error-banner" role="alert">
            {error}
          </p>
        )}

        {!snapshot && (
          <>
            <h2 className="panel__title">New run</h2>
            <SetupForm withStrategy submitLabel="Create run" busy={busy} onSubmit={createRun} />
          </>
        )}

        {snapshot && (
          <>
            <MetricsStrip summary={snapshot.summary} orders={snapshot.orders} />

            {placing && (
              <PlaceOrderPanel
                placing={placing}
                busy={busy}
                error={placeError}
                onSubmit={submitOrder}
                onBack={() => setPlacing((p) => (p ? { stage: 'dropoff', pickup: p.pickup } : p))}
                onCancel={() => setPlacing(null)}
              />
            )}

            {selectedOrder && !placing && (
              <OrderDetail
                order={selectedOrder}
                courier={snapshot.couriers.find((c) => c.id === selectedOrder.courierId)}
                onCancel={cancelOrder}
                onClose={() => setSelectedOrderId(null)}
              />
            )}

            <div className="tabs" role="tablist" aria-label="Run details">
              {(
                [
                  ['orders', 'Orders'],
                  ['couriers', 'Couriers'],
                  ['log', 'Event log'],
                ] as [Tab, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  role="tab"
                  aria-selected={tab === value}
                  className={tab === value ? 'is-selected' : ''}
                  onClick={() => setTab(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="tab-body">
              {tab === 'orders' && (
                <OrderList orders={snapshot.orders} selectedOrderId={selectedOrderId} onSelect={selectOrder} />
              )}
              {tab === 'couriers' && (
                <CourierList couriers={snapshot.couriers} selectedCourierId={selectedCourierId} onSelect={selectCourier} />
              )}
              {tab === 'log' && <EventLog events={snapshot.events} />}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
