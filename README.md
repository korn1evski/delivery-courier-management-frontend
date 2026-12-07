# Delivery and Courier Management Simulator — Frontend

[![CI](https://github.com/korn1evski/delivery-courier-management-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/korn1evski/delivery-courier-management-frontend/actions/workflows/ci.yml)

*Simulator pentru gestionarea livrărilor și a curierilor*

Web dashboard for the delivery simulator, built for the **ASS** and **TPSS** university project. It talks to the backend ([delivery-courier-management-backend](https://github.com/korn1evski/delivery-courier-management-backend)) through its API gateway.

- **React 19 + TypeScript + Vite**, no UI or chart libraries: the city map and the charts are drawn in SVG.
- **Live updates** with Server-Sent Events: the backend pushes a snapshot after every virtual minute.

## Screens

### Live run

- **New run:** orders, couriers, duration, seed and dispatch strategy.
- **City map:** pickup points (squares), customers (circles), couriers moving along the streets with short trails, and the route of every active order. Click a courier or a customer to select it.
- **Controls:** start, pause, resume, step 1 or 5 virtual minutes, stop. Each button sends one command to the backend (Command pattern).
- **Metrics:** delivered orders, average delivery time, courier cost in MDL, orders in progress.
- **Orders, couriers and event log** tabs.
- **Order details:** the order's lifecycle, its price breakdown from order-service (Decorator pattern), and a **Cancel order** button that appears only while order-service allows cancellation (State pattern).

### Compare strategies

- Runs the same scenario (same seed) with **Nearest courier**, **Lowest cost** and **Least loaded**, each on its own copy of the scenario (Builder + Prototype on the backend).
- Shows the winner of each metric: fastest, cheapest, most even workload.
- **Deliveries over time** and **deliveries per courier** charts.
- **Report from statistics-service** (Composite pattern on the backend). Statistics arrive asynchronously through RabbitMQ, so the screen shows *"Collecting statistics: 240 of 300 events received"* until every event the simulation sent has arrived.

## Running

Start the backend first (from the backend repository):

```bash
docker compose up --build
```

Then, in this repository:

```bash
npm install
npm run dev
```

Open http://localhost:5173. In development, Vite forwards `/api` to the API gateway on `http://localhost:8080` (set `API_GATEWAY` to use another address).

### Production build

```bash
npm run build      # type check + build into dist/
npm run preview
```

### Docker

```bash
docker build -t delivery-courier-management-frontend .
docker run -p 3000:80 --add-host=host.docker.internal:host-gateway delivery-courier-management-frontend
```

Open http://localhost:3000. nginx serves the app and forwards `/api` (including the live stream) to the gateway on the host's port 8080.

## Project structure

```
src/
  api/          types matching the backend responses, and the HTTP client
  hooks/        useRunStream: Server-Sent Events subscription
  components/   CityMap, RunControls, MetricsStrip, OrderList, CourierList, OrderDetail,
                EventLog, SetupForm, ReportTree, charts/
  views/        RunView (live run) and CompareView (strategy comparison)
  lib/          labels, colours and number formatting
  styles.css    design tokens and all styles
```

## Design

The city is drawn as a municipal street plan: cool grey blocks, white streets with a wider avenue every fifth street, and a few parks. Vehicles have their own colour and shape (bicycle: green circle, scooter: saffron diamond, car: cobalt rectangle). Strategies have separate colours (violet, teal, vermilion) so they never mix with vehicles. Typography is Fira Sans with tabular figures, so changing numbers do not jitter. Animation is limited to what the simulation itself does: couriers moving, and the route of the selected order.
