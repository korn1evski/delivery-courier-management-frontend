import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import type { CommandType, OrderKind, PlaceOrderRequest, Point, RunConfig, RunSnapshot, VehicleType } from '../api/types';
import { CityMap, type PlacingState } from '../components/CityMap';
import { CourierDetail } from '../components/CourierDetail';
import { CourierList } from '../components/CourierList';
import { EventLog } from '../components/EventLog';
import { HireCourierPanel } from '../components/HireCourierPanel';
import { MapLegend } from '../components/MapLegend';
import { MetricsStrip } from '../components/MetricsStrip';
import { OrderDetail } from '../components/OrderDetail';
import { OrderList } from '../components/OrderList';
import { PlaceOrderPanel } from '../components/PlaceOrderPanel';
import { ReplayBar } from '../components/ReplayBar';
import { RunControls } from '../components/RunControls';
import { SetupForm, defaultConfig } from '../components/SetupForm';
import { useRunStream } from '../hooks/useRunStream';
import { PatternLensContext, PatternTag, SpotlightContext } from '../patterns/PatternTag';
import { PatternActivity } from '../components/PatternActivity';

type Tab = 'orders' | 'couriers' | 'log' | 'commands';

/** "SPEED 4x" → "SpeedCommand(4x)", "STEP 5" → "StepCommand(5 min)". */
function commandClass(text: string) {
  const [name, arg] = text.split(' ');
  const cls = name.charAt(0) + name.slice(1).toLowerCase() + 'Command';
  if (name === 'COMPARE') return 'runToCompletion() (comparison)';
  if (name === 'STEP') return `${cls}(${arg} min)`;
  if (name === 'SPEED') return `${cls}(${arg})`;
  return `${cls}()`;
}

const kindWeights: Record<OrderKind, [number, number]> = {
  FOOD: [0.5, 4],
  GROCERY: [2, 12],
  PARCEL: [0.5, 20],
};

/** A random but valid order from one of the run's shops to a random street corner. */
function randomOrder(snapshot: RunSnapshot): PlaceOrderRequest {
  const shops = snapshot.orders.map((o) => o.pickup);
  const n = snapshot.gridSize;
  const pickup = shops.length ? shops[Math.floor(Math.random() * shops.length)] : { x: Math.floor(n / 2), y: Math.floor(n / 2) };
  let dropoff = pickup;
  while (dropoff.x === pickup.x && dropoff.y === pickup.y) {
    dropoff = { x: Math.floor(Math.random() * n), y: Math.floor(Math.random() * n) };
  }
  const kinds: OrderKind[] = ['FOOD', 'GROCERY', 'PARCEL'];
  const type = kinds[Math.floor(Math.random() * kinds.length)];
  const [min, max] = kindWeights[type];
  const weightKg = Math.round((min + Math.random() * (max - min)) * 2) / 2;
  return { type, weightKg, express: Math.random() < 0.3, pickup, dropoff };
}

export function RunView({ active }: { active: boolean }) {
  const [created, setCreated] = useState<RunSnapshot | null>(null);
  const { snapshot: live, setSnapshot, status } = useRunStream(created?.id ?? null, created);
  const [busy, setBusy] = useState(false);
  const [rushBusy, setRushBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('orders');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedCourierId, setSelectedCourierId] = useState<string | null>(null);
  const [placing, setPlacing] = useState<PlacingState | null>(null);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const [orderFocus, setOrderFocus] = useState<{ tab: 'lifecycle' | 'dispatch' | 'price' | 'events'; key: number } | null>(null);
  const lens = useContext(PatternLensContext);
  const spotlight = useContext(SpotlightContext);

  // Replay: every snapshot received while the run is live is kept, so a finished run can be replayed.
  const history = useRef<RunSnapshot[]>([]);
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [replaying, setReplaying] = useState(false);

  useEffect(() => {
    history.current = [];
    setReplayIndex(null);
    setReplaying(false);
  }, [created]);

  useEffect(() => {
    if (!live) return;
    const last = history.current[history.current.length - 1];
    if (!last || last.summary.minute !== live.summary.minute || last.orders.length !== live.orders.length) {
      history.current.push(live);
    } else {
      history.current[history.current.length - 1] = live;
    }
  }, [live]);

  // "Show me" from the How it works page: open the part of the screen where the pattern acts.
  useEffect(() => {
    if (!spotlight || !live) return;
    const orderTabs = { state: 'lifecycle', chain: 'dispatch', strategy: 'dispatch', decorator: 'price', observer: 'events' } as const;
    if (spotlight in orderTabs) {
      const tab = orderTabs[spotlight as keyof typeof orderTabs];
      const candidate =
        live.orders.find((o) => o.dispatch && o.status !== 'DELIVERED') ?? live.orders.find((o) => o.dispatch) ?? live.orders[0];
      if (candidate) {
        setPlacing(null);
        setSelectedCourierId(null);
        setSelectedOrderId(candidate.id);
        setOrderFocus({ tab, key: Date.now() });
      }
    } else if (spotlight === 'command') {
      setSelectedOrderId(null);
      setTab('commands');
    } else if (spotlight === 'factory-method' && live.summary.state !== 'FINISHED') {
      setSelectedOrderId(null);
      setPlacing({ kind: 'order', stage: 'pickup' });
    }
    // Only react when a new pattern is asked for, not on every snapshot.
  }, [spotlight]);

  const finished = live?.summary.state === 'FINISHED';
  const snapshot = finished && replayIndex !== null ? history.current[replayIndex] ?? live : live;
  // Controls always follow the real run (finished), only the clock shows the replayed minute.
  const controlsSnapshot =
    live && snapshot && snapshot !== live ? { ...live, summary: { ...live.summary, minute: snapshot.summary.minute } } : live;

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

  const sendCommand = useCallback(
    (type: CommandType, minutes?: number, speed?: number) =>
      live && run(async () => setSnapshot(await api.command(live.id, type, minutes, speed))),
    // The command targets the run by id, so the callback only changes with the run.
    [live?.id],
  );

  const toggleOrderPlacing = () => {
    setPlaceError(null);
    setPlacing((current) => (current?.kind === 'order' ? null : { kind: 'order', stage: 'pickup' }));
    setSelectedOrderId(null);
    setSelectedCourierId(null);
  };

  const toggleHiring = () => {
    setPlaceError(null);
    setPlacing((current) => (current?.kind === 'courier' ? null : { kind: 'courier', stage: 'position', vehicle: 'BICYCLE' }));
    setSelectedOrderId(null);
    setSelectedCourierId(null);
  };

  const hire = async (vehicle: VehicleType, position: Point) => {
    if (!live) return;
    setPlaceError(null);
    try {
      const next = await api.hireCourier(live.id, vehicle, position);
      setSnapshot(next);
      setPlacing(null);
      setSelectedCourierId(next.couriers[next.couriers.length - 1]?.id ?? null);
      setTab('couriers');
    } catch (e) {
      setPlaceError((e as Error).message);
    }
  };

  const pickPoint = (point: Point) => {
    setPlaceError(null);
    if (placing?.kind === 'courier') {
      hire(placing.vehicle, point);
      return;
    }
    setPlacing((current) => {
      if (!current || current.kind !== 'order') return current;
      if (current.stage === 'pickup') return { kind: 'order', stage: 'dropoff', pickup: point };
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
    if (!live) return;
    setBusy(true);
    setPlaceError(null);
    try {
      const next = await api.placeOrder(live.id, order);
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

  const rushHour = async () => {
    if (!live || rushBusy) return;
    setRushBusy(true);
    setError(null);
    try {
      let latest = live;
      for (let i = 0; i < 5; i++) latest = await api.placeOrder(live.id, randomOrder(latest));
      setSnapshot(latest);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRushBusy(false);
    }
  };

  // Keyboard shortcuts (only while this view is shown and no text field has focus).
  useEffect(() => {
    if (!active || !live) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
      const state = live.summary.state;
      if (e.key === 'Escape') {
        setPlacing(null);
        setSelectedOrderId(null);
        setSelectedCourierId(null);
        return;
      }
      if (state === 'FINISHED') return;
      if (e.key === ' ') {
        e.preventDefault();
        sendCommand(state === 'CREATED' ? 'START' : state === 'RUNNING' ? 'PAUSE' : 'RESUME');
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        sendCommand('SPEED', undefined, [1, 2, 4, 8][Number(e.key) - 1]);
      } else if (e.key === 'o' || e.key === 'O') {
        toggleOrderPlacing();
      } else if (e.key === 'h' || e.key === 'H') {
        toggleHiring();
      } else if (e.key === 'r' || e.key === 'R') {
        rushHour();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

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
  const selectedCourier = snapshot?.couriers.find((c) => c.id === selectedCourierId);
  const placingKind = placing?.kind ?? null;

  return (
    <div className="run-view">
      <section className="stage" aria-label="City">
        {controlsSnapshot ? (
          <RunControls
            snapshot={controlsSnapshot}
            busy={busy}
            onCommand={sendCommand}
            onNewRun={() => setCreated(null)}
            placing={placingKind}
            onPlaceOrder={toggleOrderPlacing}
            onHireCourier={toggleHiring}
            onRushHour={rushHour}
            rushBusy={rushBusy}
          />
        ) : (
          <div className="stage__intro">
            <h1>Run the city</h1>
            <p>
              Choose how many orders and couriers to simulate, pick a dispatch strategy and watch every order go from
              created to delivered. Place orders and hire couriers while it runs.
            </p>
          </div>
        )}

        {finished && live && (
          <ReplayBar
            minutes={history.current.map((s) => s.summary.minute)}
            index={replayIndex}
            playing={replaying}
            onIndex={setReplayIndex}
            onPlaying={setReplaying}
          />
        )}

        <div className={`map-frame${snapshot ? '' : ' map-frame--empty'}`}>
          <span className="map-frame__tags">
            <PatternTag id="adapter" />
            <PatternTag id="chain" />
          </span>
          <CityMap
            gridSize={snapshot?.gridSize ?? 20}
            seed={snapshot?.seed ?? defaultConfig.seed}
            minute={snapshot?.summary.minute ?? 0}
            couriers={snapshot?.couriers ?? []}
            orders={snapshot?.orders ?? []}
            selectedOrderId={selectedOrderId}
            selectedCourierId={selectedCourierId}
            placing={finished ? null : placing}
            onPlacePoint={pickPoint}
            animationMs={replaying ? 120 : 300}
            onSelectOrder={(id) => {
              selectOrder(id);
              setTab('orders');
            }}
            onSelectCourier={selectCourier}
          />
        </div>

        {lens && snapshot && <PatternActivity events={snapshot.events} />}

        <div className="stage__footer">
          <MapLegend />
          {live && (
            <span className={`stream-status stream-status--${status}`}>
              {status === 'live' && 'Live'}
              {status === 'connecting' && 'Connecting…'}
              {status === 'closed' && (replayIndex !== null ? 'Replay' : 'Run finished')}
              {status === 'error' && 'Live updates stopped. Refresh the page.'}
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
            <h2 className="panel__title">
              New run <PatternTag id="builder" /> <PatternTag id="facade" />
            </h2>
            <SetupForm withStrategy submitLabel="Create run" busy={busy} onSubmit={createRun} />
            <p className="shortcuts">
              Shortcuts while running: <kbd>Space</kbd> start or pause, <kbd>1</kbd>–<kbd>4</kbd> speed, <kbd>O</kbd> place
              an order, <kbd>H</kbd> hire a courier, <kbd>R</kbd> rush hour, <kbd>Esc</kbd> cancel.
            </p>
          </>
        )}

        {snapshot && (
          <>
            <MetricsStrip summary={snapshot.summary} orders={snapshot.orders} />

            {placing?.kind === 'order' && !finished && (
              <PlaceOrderPanel
                placing={placing}
                busy={busy}
                error={placeError}
                onSubmit={submitOrder}
                onBack={() => setPlacing((p) => (p?.kind === 'order' ? { kind: 'order', stage: 'dropoff', pickup: p.pickup } : p))}
                onCancel={() => setPlacing(null)}
              />
            )}

            {placing?.kind === 'courier' && !finished && (
              <HireCourierPanel
                vehicle={placing.vehicle}
                error={placeError}
                onVehicle={(vehicle) => setPlacing({ kind: 'courier', stage: 'position', vehicle })}
                onCancel={() => setPlacing(null)}
              />
            )}

            {selectedOrder && !placing && (
              <OrderDetail
                key={`${selectedOrder.id}-${orderFocus?.key ?? 0}`}
                initialTab={orderFocus?.tab}
                order={selectedOrder}
                couriers={snapshot.couriers}
                courier={snapshot.couriers.find((c) => c.id === selectedOrder.courierId)}
                onCancel={async (orderId) => {
                  const result = await run(() => api.cancelOrder(snapshot.id, orderId));
                  return result?.accepted ?? false;
                }}
                onClose={() => setSelectedOrderId(null)}
              />
            )}

            {selectedCourier && !placing && (
              <CourierDetail
                courier={selectedCourier}
                orders={snapshot.orders}
                onSelectOrder={(id) => {
                  setSelectedCourierId(null);
                  setSelectedOrderId(id);
                  setTab('orders');
                }}
                onClose={() => setSelectedCourierId(null)}
              />
            )}

            <div className="tabs" role="tablist" aria-label="Run details">
              {(
                [
                  ['orders', `Orders ${snapshot.orders.length}`],
                  ['couriers', `Couriers ${snapshot.couriers.length}`],
                  ['log', 'Event log'],
                  ['commands', `Commands ${snapshot.commands.length}`],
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
              {tab === 'orders' && <OrderList orders={snapshot.orders} selectedOrderId={selectedOrderId} onSelect={selectOrder} />}
              {tab === 'couriers' && (
                <CourierList couriers={snapshot.couriers} selectedCourierId={selectedCourierId} onSelect={selectCourier} />
              )}
              {tab === 'log' && <EventLog events={snapshot.events} />}
              {tab === 'commands' && (
                <div className="commands">
                  <p className="muted">
                    Every control you used became a command object on the server, executed the same way and recorded here.{' '}
                    <PatternTag id="command" />
                  </p>
                  {snapshot.commands.length === 0 ? (
                    <p className="empty">No commands yet. Press Start, Pause, a speed or Step.</p>
                  ) : (
                    <ol className="event-log">
                      {[...snapshot.commands].reverse().map((c, i) => {
                        const [minute, ...name] = c.replace('t=', '').split(' ');
                        return (
                          <li key={`${c}-${i}`} className="event">
                            <span className="event__minute">{minute.padStart(3, '0')}</span>
                            <span className="event__message">
                              <code>{commandClass(name.join(' '))}</code>
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
