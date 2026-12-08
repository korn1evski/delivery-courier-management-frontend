// The 12 design patterns of the project, explained for someone new to them.
// Used by the pattern tags on screen and by the "How it works" page.

export type PatternId =
  | 'factory-method'
  | 'builder'
  | 'prototype'
  | 'adapter'
  | 'decorator'
  | 'facade'
  | 'composite'
  | 'strategy'
  | 'state'
  | 'observer'
  | 'command'
  | 'chain';

export type PatternCategory = 'Creational' | 'Structural' | 'Behavioral';

export interface PatternInfo {
  name: string;
  category: PatternCategory;
  /** One plain sentence: what the pattern does. */
  simple: string;
  /** An everyday comparison. */
  analogy: string;
  /** Steps shown as a small flow diagram. */
  flow: string[];
  service: string;
  code: string;
  problem: string;
  /** What it does on this screen. */
  here: string;
  /** How to see it in the app. */
  where: string;
  view: 'run' | 'compare';
}

export const categoryMeaning: Record<PatternCategory, string> = {
  Creational: 'How objects are created.',
  Structural: 'How objects are put together.',
  Behavioral: 'How objects work together and share responsibilities.',
};

export const patterns: Record<PatternId, PatternInfo> = {
  'factory-method': {
    name: 'Factory Method',
    category: 'Creational',
    simple: 'Each kind of order has its own "creator" that builds and checks it, so the rest of the code never asks "what type is this?".',
    analogy: 'A restaurant kitchen: you order "pizza" or "soup", and each station knows its own recipe and rules.',
    flow: ['Order type chosen', 'Matching creator', 'FoodOrder / GroceryOrder / ParcelOrder', 'Validated (weight, insurance)'],
    service: 'order-service',
    code: 'domain/factory/OrderCreator, OrderCreators → FoodOrder, GroceryOrder, ParcelOrder',
    problem: 'Each order type has its own weight limit, insurance rule, time limit and base price. Creating orders must not need a switch over types.',
    here: 'The order type you choose is built by its own creator, which validates it. Try a 7 kg food order: it is refused.',
    where: 'Live run → Place an order → pick a shop and a customer → choose Food, 7 kg → Place order.',
    view: 'run',
  },
  builder: {
    name: 'Builder',
    category: 'Creational',
    simple: 'Builds a complicated object step by step from many optional settings, then checks it at the end.',
    analogy: 'Ordering a custom sandwich: bread, then filling, then sauce, then "make it".',
    flow: ['seed(42)', 'orderCount(20)', 'courierCount(5)', 'build()', 'Scenario'],
    service: 'simulation-service',
    code: 'domain/model/ScenarioBuilder',
    problem: 'A scenario has many optional settings plus a seeded generation step; a constructor with seven arguments would be unreadable.',
    here: 'These settings go into the builder, which generates the city, couriers and orders from the seed. The preview shows the exact calls.',
    where: 'Live run → New run form: watch the builder preview change as you move the sliders.',
    view: 'run',
  },
  prototype: {
    name: 'Prototype',
    category: 'Creational',
    simple: 'Makes independent copies of an existing object instead of building it again.',
    analogy: 'Photocopying an exam so three students get exactly the same paper.',
    flow: ['Scenario built once', 'copy()', 'copy()', 'copy()', 'Three independent runs'],
    service: 'simulation-service',
    code: 'domain/model/Scenario.copy(), Courier.copy()',
    problem: 'A fair comparison needs identical starting conditions for every strategy, and one run must never change another.',
    here: 'The scenario is built once; each strategy gets its own deep copy, so only the strategy differs.',
    where: 'Compare strategies → Run comparison (or Live race): three runs start from identical copies.',
    view: 'compare',
  },
  adapter: {
    name: 'Adapter',
    category: 'Structural',
    simple: 'Wraps something with an incompatible interface so it can be used through the interface the rest of the code expects.',
    analogy: 'A travel plug adapter: the same charger works with a different socket.',
    flow: ['Simulation asks distanceKm()', 'RoutingService', 'GridRoutingAdapter or MapApiRoutingAdapter', 'Grid calculator / map client'],
    service: 'simulation-service',
    code: 'domain/routing/GridRoutingAdapter, MapApiRoutingAdapter',
    problem: 'Two distance calculators have incompatible APIs (city blocks vs metres and coordinates).',
    here: 'Every distance on this map comes through one RoutingService interface, whichever calculator is behind it.',
    where: 'Live run → New run → Distance calculator: choose City grid or Map service. The run works the same way.',
    view: 'run',
  },
  decorator: {
    name: 'Decorator',
    category: 'Structural',
    simple: 'Adds extra behaviour by wrapping an object in layers, each adding one thing.',
    analogy: 'Gift wrapping: a box, then paper, then a ribbon. Each layer adds something without changing the box.',
    flow: ['Base price', '+ Heavy item', '+ Insurance', '+ Express 40%', 'Final price'],
    service: 'order-service',
    code: 'domain/pricing/BaseDeliveryPrice, ExpressCharge, InsuranceCharge, HeavyItemSurcharge',
    problem: 'Extras combine freely; a subclass per combination would explode, and one big if/else would be hard to extend.',
    here: 'Each layer of this price is one decorator wrapped around the one inside it.',
    where: 'Live run → click any order → Price tab.',
    view: 'run',
  },
  facade: {
    name: 'Facade',
    category: 'Structural',
    simple: 'One simple entry point that hides a complicated set of parts behind it.',
    analogy: 'A hotel reception desk: one place to ask, and they coordinate cleaning, kitchen and maintenance.',
    flow: ['Create run', 'SimulationFacade', 'Builder + Prototype + Adapter + Chain + Strategy + Gateway'],
    service: 'simulation-service',
    code: 'application/SimulationFacade',
    problem: 'Starting a run touches the builder, prototypes, routing, eligibility chain, strategy, gateway and commands.',
    here: 'The API calls one facade method; it coordinates everything else.',
    where: 'Live run → Create run: one request, and the facade sets up the whole simulation.',
    view: 'run',
  },
  composite: {
    name: 'Composite',
    category: 'Structural',
    simple: 'Treats a single item and a group of items the same way, so trees can be handled with one piece of code.',
    analogy: 'Folders and files: a folder can hold files and other folders, and "size" works for both.',
    flow: ['Comparison report', 'Run group', 'Cost group', 'Metric'],
    service: 'statistics-service',
    code: 'domain/report/ReportComponent, MetricLeaf, MetricGroup',
    problem: 'Reports mix single values with nested groups; rendering should not care how deep the tree is.',
    here: 'Every group and every metric in this report is a node of the same interface.',
    where: 'Compare strategies → Run comparison → Report from statistics-service at the bottom.',
    view: 'compare',
  },
  strategy: {
    name: 'Strategy',
    category: 'Behavioral',
    simple: 'Several interchangeable algorithms behind one interface; you pick one and the rest of the code does not change.',
    analogy: 'A navigation app: fastest route, shortest route or no tolls. Same trip, different rule.',
    flow: ['Eligible couriers', 'Nearest / Lowest cost / Least loaded', 'Score each courier', 'Lowest score wins'],
    service: 'simulation-service',
    code: 'domain/dispatch/NearestCourierStrategy, LowestCostStrategy, LeastLoadedStrategy',
    problem: 'Several courier-selection algorithms must be swappable and compared on the same scenario.',
    here: 'This run dispatches with the strategy shown; the simulation loop never changes.',
    where: 'Live run → click an assigned order → Why this courier: the scores the strategy gave each courier.',
    view: 'run',
  },
  state: {
    name: 'State',
    category: 'Behavioral',
    simple: 'An object changes its behaviour when its state changes; each state decides what is allowed next.',
    analogy: 'A parcel at the post office: you can cancel it before it ships, but not once it is on the truck.',
    flow: ['Created', 'Assigned', 'Picked up', 'In transit', 'Delivered'],
    service: 'order-service',
    code: 'domain/state/CreatedState, AssignedState, PickedUpState, InTransitState, DeliveredState, CancelledState',
    problem: 'What an order may do depends on its status; the same conditions would otherwise be repeated everywhere.',
    here: 'Each step is a state object. The cancel button only appears while the current state allows it.',
    where: 'Live run → click an order → Lifecycle: the state diagram and the cancel rule.',
    view: 'run',
  },
  observer: {
    name: 'Observer',
    category: 'Behavioral',
    simple: 'When something happens, everyone who subscribed is notified, without the sender knowing who they are.',
    analogy: 'A YouTube channel: subscribers are notified of a new video; the channel does not call each one.',
    flow: ['Order status changes', 'OrderEventPublisher', 'History', 'RabbitMQ → statistics', 'Late-delivery warning'],
    service: 'order-service → RabbitMQ → statistics-service',
    code: 'domain/event/OrderEventPublisher + listeners (history, RabbitMQ, late-delivery warning)',
    problem: 'Several unrelated reactions to a status change; the order service must not depend on all of them.',
    here: 'Every status change is published to listeners; one writes the history, one forwards it to RabbitMQ for statistics.',
    where: 'Live run → click an order → Events tab: the history written by a listener. Also the statistics report.',
    view: 'run',
  },
  command: {
    name: 'Command',
    category: 'Behavioral',
    simple: 'Turns each request into an object, so requests can be executed the same way, logged and extended.',
    analogy: 'Orders written on tickets in a restaurant: each ticket is handled the same way and kept as a record.',
    flow: ['Button pressed', 'PauseCommand / SpeedCommand …', 'execute(run)', 'Recorded in the command log'],
    service: 'simulation-service',
    code: 'domain/command/StartCommand, PauseCommand, ResumeCommand, StepCommand, StopCommand, SpeedCommand',
    problem: 'Run controls should be handled uniformly and recorded, and new controls added without touching the others.',
    here: 'Each button sends one command object; see them in the Commands tab.',
    where: 'Live run → press Start, Pause, a speed → open the Commands tab.',
    view: 'run',
  },
  chain: {
    name: 'Chain of Responsibility',
    category: 'Behavioral',
    simple: 'A request passes through a chain of handlers; each one does its part and passes the rest on.',
    analogy: 'Airport security: ticket check, then passport, then baggage scan. Each checkpoint can stop you.',
    flow: ['All couriers', 'Available?', 'Can carry the weight?', 'Within range?', 'Eligible couriers'],
    service: 'simulation-service',
    code: 'domain/dispatch/eligibility/AvailabilityHandler → CapacityHandler → RangeHandler',
    problem: 'Couriers must pass several independent checks before a strategy chooses; rules should be added or reordered freely.',
    here: 'Before dispatch, couriers are filtered: available, can carry the weight, within range. A heavy parcel never goes to a bicycle.',
    where: 'Live run → click an assigned order → Why this courier: each rule and who passed it.',
    view: 'run',
  },
};

export const patternOrder: PatternId[] = [
  'factory-method',
  'builder',
  'prototype',
  'adapter',
  'decorator',
  'facade',
  'composite',
  'strategy',
  'state',
  'observer',
  'command',
  'chain',
];
