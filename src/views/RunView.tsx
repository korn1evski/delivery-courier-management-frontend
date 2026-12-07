import { useState } from 'react';
import { api } from '../api/client';
import type { CommandType, RunConfig, RunSnapshot } from '../api/types';
import { CityMap } from '../components/CityMap';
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
      setCreated(next);
    });

  const sendCommand = (type: CommandType, minutes?: number) =>
    snapshot && run(async () => setSnapshot(await api.command(snapshot.id, type, minutes)));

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
          <RunControls snapshot={snapshot} busy={busy} onCommand={sendCommand} onNewRun={() => setCreated(null)} />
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
            <MetricsStrip summary={snapshot.summary} />

            {selectedOrder && (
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
