# Delivery and Courier Management Simulator: frontend

[![CI](https://github.com/korn1evski/delivery-courier-management-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/korn1evski/delivery-courier-management-frontend/actions/workflows/ci.yml)

*Simulator pentru gestionarea livrărilor și a curierilor*

Web dashboard for the delivery simulator, built for the **ASS** and **TPSS** university project. It talks to the backend ([delivery-courier-management-backend](https://github.com/korn1evski/delivery-courier-management-backend)) through its API gateway.

- **React 19 + TypeScript + Vite**, no UI or chart libraries: the city map and the charts are drawn in SVG.
- **Live updates** with Server-Sent Events: the backend pushes a snapshot after every virtual minute.

## Screens

![Live run with the design patterns view switched on](docs/screenshots/live-run.png)

More screenshots, one per design pattern, are in [docs/screenshots](docs/screenshots).

### Live run

- **New run:** orders, couriers, duration, seed and dispatch strategy.
- **City map:** shops (pickup points, with a badge for orders waiting there), customers with a countdown ring that turns green → amber → red as their delivery-time limit runs out, and couriers with a vehicle icon and a package badge while they carry an order. Couriers are animated along the streets around corners and leave short trails; active orders show their route. A pop-up appears for every delivery, and hovering anything shows a card with its details. The legend explains every symbol.
- **Controls:** start, pause, resume, step 1 or 5 virtual minutes, stop, and speed 1× / 2× / 4× / 8×. Each control sends one command to the backend (Command pattern).
- **Place an order:** choose a shop, then the customer's street corner, then the type, weight and express option. The strategy dispatches it like any other order. order-service validates it with the rules of its type (Factory Method), so for example a 7 kg food order is refused with the reason.
- **Hire a courier:** choose bicycle, scooter or car and click the corner where they start; they take orders immediately.
- **Rush hour:** five random orders at once, to see how the strategy copes under pressure.
- **Courier card:** click a courier to see their current job, deliveries, late deliveries, distance and pay.
- **Replay:** when a run finishes, scrub through it or replay it from the start.
- **Keyboard shortcuts:** <kbd>Space</kbd> start / pause / resume, <kbd>1</kbd>–<kbd>4</kbd> speed, <kbd>O</kbd> place an order, <kbd>H</kbd> hire a courier, <kbd>R</kbd> rush hour, <kbd>Esc</kbd> cancel.
- **Score:** delivered orders, on-time rate, average delivery time, courier cost in MDL.
- **Orders, couriers and event log** tabs.
- **Order details:** the order's lifecycle, its price breakdown from order-service (Decorator pattern), and a **Cancel order** button that appears only while order-service allows cancellation (State pattern).

### Compare strategies

Two modes:

- **Live race:** three runs are created from the same seed (same city, couriers and orders), one per strategy, and run live side by side with a shared speed control and pause. When all finish, each lane shows what its strategy won: fastest, cheapest or most even.
- **Instant results:**

- Runs the same scenario (same seed) with **Nearest courier**, **Lowest cost** and **Least loaded**, each on its own copy of the scenario (Builder + Prototype on the backend).
- Shows the winner of each metric: fastest, cheapest, most even workload.
- **Deliveries over time** and **deliveries per courier** charts.
- **Report from statistics-service** (Composite pattern on the backend). Statistics arrive asynchronously through RabbitMQ, so the screen shows *"Collecting statistics: 240 of 300 events received"* until every event the simulation sent has arrived.

### How it works and the design patterns view

- **How it works** (third tab): the microservices architecture and all 12 design patterns in plain words, each with an everyday analogy, a small flow diagram, where to see it and a **Show me** button that opens the right screen, switches the pattern tags on and highlights the pattern.
- **Show design patterns** (switch in the top bar): pink tags mark the pattern behind each part of the screen; click one for a plain explanation, the problem it solves and the backend classes. A **Patterns at work** feed under the map says, live, which pattern did what.
- **Order panel**, one tab per pattern at work:
  - *Lifecycle*: the order's **State** diagram: current state, allowed moves, no cancelling after pickup.
  - *Why this courier*: the eligibility rules one by one (**Chain of Responsibility**) and the score each courier got (**Strategy**).
  - *Price*: the base price wrapped in each extra (**Decorator**).
  - *Events*: the listeners notified and the history they wrote (**Observer**).
- **Commands** tab: every control you used, as the **Command** object the server executed.
- **New run** form: a live preview of the **Builder** calls, and a choice of distance calculator (city grid or map service), which are the two **Adapters**.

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
  views/        RunView (live run), CompareView and RaceView (strategy comparison)
  patterns/     the 12 patterns and the tags of the patterns view
  components/map/  courier layer (street-following animation) and map symbols
  lib/          labels, colours, number formatting and street geometry
  styles.css    design tokens and all styles
```

## Design

The city is drawn as a municipal street plan: cool grey blocks, white streets with a wider avenue every fifth street, and a few parks. Vehicles have their own colour and icon (bicycle: cyan, scooter: saffron, car: cobalt); green is reserved for delivered orders. Couriers always stay on the streets: the map uses the same routing rule as the backend (`src/lib/streets.ts` and `Courier.moveTowards`). Strategies have separate colours (violet, teal, vermilion) so they never mix with vehicles. Typography is Fira Sans with tabular figures, so changing numbers do not jitter. Animation is limited to what the simulation itself does: couriers moving, and the route of the selected order.
