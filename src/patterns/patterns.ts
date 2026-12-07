// The 12 design patterns of the project, as shown by the "Patterns" view.
// Each entry says where the pattern lives in the backend and which problem it solves.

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
  service: string;
  code: string;
  problem: string;
  here: string;
}

export const patterns: Record<PatternId, PatternInfo> = {
  'factory-method': {
    name: 'Factory Method',
    category: 'Creational',
    service: 'order-service',
    code: 'domain/factory/OrderCreator, OrderCreators → FoodOrder, GroceryOrder, ParcelOrder',
    problem: 'Each order type has its own weight limit, insurance rule, time limit and base price. Creating orders must not need a switch over types.',
    here: 'The order type you choose is built by its own creator, which validates it. Try a 7 kg food order: it is refused.',
  },
  builder: {
    name: 'Builder',
    category: 'Creational',
    service: 'simulation-service',
    code: 'domain/model/ScenarioBuilder',
    problem: 'A scenario has many optional settings plus a seeded generation step; a constructor with seven arguments would be unreadable.',
    here: 'These settings go into the builder, which generates the city, couriers and orders from the seed.',
  },
  prototype: {
    name: 'Prototype',
    category: 'Creational',
    service: 'simulation-service',
    code: 'domain/model/Scenario.copy(), Courier.copy()',
    problem: 'A fair comparison needs identical starting conditions for every strategy, and one run must never change another.',
    here: 'The scenario is built once; each strategy gets its own deep copy.',
  },
  adapter: {
    name: 'Adapter',
    category: 'Structural',
    service: 'simulation-service',
    code: 'domain/routing/GridRoutingAdapter, MapApiRoutingAdapter',
    problem: 'Two distance calculators have incompatible APIs (city blocks vs metres and coordinates).',
    here: 'Every distance on this map comes through one RoutingService interface, whichever calculator is behind it.',
  },
  decorator: {
    name: 'Decorator',
    category: 'Structural',
    service: 'order-service',
    code: 'domain/pricing/BaseDeliveryPrice, ExpressCharge, InsuranceCharge, HeavyItemSurcharge',
    problem: 'Extras combine freely; a subclass per combination would explode, and one big if/else would be hard to extend.',
    here: 'Each line of this price is one decorator wrapped around the base price.',
  },
  facade: {
    name: 'Facade',
    category: 'Structural',
    service: 'simulation-service',
    code: 'application/SimulationFacade',
    problem: 'Starting a run touches the builder, prototypes, routing, eligibility chain, strategy, gateway and commands.',
    here: 'The API calls one facade method; it coordinates everything else.',
  },
  composite: {
    name: 'Composite',
    category: 'Structural',
    service: 'statistics-service',
    code: 'domain/report/ReportComponent, MetricLeaf, MetricGroup',
    problem: 'Reports mix single values with nested groups; rendering should not care how deep the tree is.',
    here: 'Every group and every metric in this report is a node of the same interface.',
  },
  strategy: {
    name: 'Strategy',
    category: 'Behavioral',
    service: 'simulation-service',
    code: 'domain/dispatch/NearestCourierStrategy, LowestCostStrategy, LeastLoadedStrategy',
    problem: 'Several courier-selection algorithms must be swappable and compared on the same scenario.',
    here: 'This run dispatches with the strategy shown; the simulation loop never changes.',
  },
  state: {
    name: 'State',
    category: 'Behavioral',
    service: 'order-service',
    code: 'domain/state/CreatedState, AssignedState, PickedUpState, InTransitState, DeliveredState, CancelledState',
    problem: 'What an order may do depends on its status; the same conditions would otherwise be repeated everywhere.',
    here: 'Each step is a state object. The cancel button only appears while the current state allows it.',
  },
  observer: {
    name: 'Observer',
    category: 'Behavioral',
    service: 'order-service → RabbitMQ → statistics-service',
    code: 'domain/event/OrderEventPublisher + listeners (history, RabbitMQ, late-delivery warning)',
    problem: 'Several unrelated reactions to a status change; the order service must not depend on all of them.',
    here: 'Every status change is published to listeners; one forwards it to RabbitMQ for statistics.',
  },
  command: {
    name: 'Command',
    category: 'Behavioral',
    service: 'simulation-service',
    code: 'domain/command/StartCommand, PauseCommand, ResumeCommand, StepCommand, StopCommand, SpeedCommand',
    problem: 'Run controls should be handled uniformly and recorded, and new controls added without touching the others.',
    here: 'Each button sends one command object; see them in the event log.',
  },
  chain: {
    name: 'Chain of Responsibility',
    category: 'Behavioral',
    service: 'simulation-service',
    code: 'domain/dispatch/eligibility/AvailabilityHandler → CapacityHandler → RangeHandler',
    problem: 'Couriers must pass several independent checks before a strategy chooses; rules should be added or reordered freely.',
    here: 'Before dispatch, couriers are filtered: available, can carry the weight, within range. A heavy parcel never goes to a bicycle.',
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
