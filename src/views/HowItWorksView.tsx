import { categoryMeaning, patternOrder, patterns, type PatternCategory, type PatternId } from '../patterns/patterns';
import { PatternFlow } from '../patterns/PatternTag';

const categories: PatternCategory[] = ['Creational', 'Structural', 'Behavioral'];

/** Plain-language tour of the architecture and the 12 design patterns, with "Show me" links. */
export function HowItWorksView({ onShow }: { onShow: (id: PatternId) => void }) {
  return (
    <div className="how">
      <header className="how__intro">
        <h1>How it works</h1>
        <p>
          The simulator is split into four small services. The live map and the comparison you see are built from 12
          design patterns: reusable solutions to common design problems. Each card below explains one in plain words and
          has a <strong>Show me</strong> button that opens the screen where it works and highlights it.
        </p>
      </header>

      <section className="how__arch" aria-label="Architecture">
        <h2>Architecture: microservices</h2>
        <div className="arch">
          <div className="arch__box arch__box--client">
            <strong>This web app</strong>
            <span>React</span>
          </div>
          <span className="arch__arrow" aria-hidden>
            REST + live updates
          </span>
          <div className="arch__box">
            <strong>api-gateway</strong>
            <span>one entry point</span>
          </div>
          <span className="arch__arrow" aria-hidden />
          <div className="arch__services">
            <div className="arch__box">
              <strong>simulation-service</strong>
              <span>city, clock, couriers, dispatch</span>
            </div>
            <div className="arch__box">
              <strong>order-service</strong>
              <span>order rules and prices, own database</span>
            </div>
            <div className="arch__box">
              <strong>statistics-service</strong>
              <span>reports, own database</span>
            </div>
          </div>
        </div>
        <p className="muted">
          The simulation calls order-service directly (it needs an answer at once). Order-service publishes every status
          change to RabbitMQ, and statistics-service picks them up later, so statistics never slow down the simulation.
          Each service is organised in layers: API, application, domain (the business rules and the patterns),
          infrastructure.
        </p>
      </section>

      {categories.map((category) => (
        <section key={category} className="how__category" aria-label={`${category} patterns`}>
          <div className="how__category-head">
            <h2>{category} patterns</h2>
            <p className="muted">{categoryMeaning[category]}</p>
          </div>
          <div className="how__grid">
            {patternOrder
              .filter((id) => patterns[id].category === category)
              .map((id) => {
                const p = patterns[id];
                return (
                  <article key={id} className="how-card">
                    <h3>{p.name}</h3>
                    <p className="how-card__simple">{p.simple}</p>
                    <p className="how-card__analogy">Like {p.analogy.charAt(0).toLowerCase() + p.analogy.slice(1)}</p>
                    <PatternFlow steps={p.flow} />
                    <p className="how-card__here">
                      <span className="how-card__label">In this app</span>
                      {p.here}
                    </p>
                    <p className="how-card__where">
                      <span className="how-card__label">Where to see it</span>
                      {p.where}
                    </p>
                    <footer className="how-card__footer">
                      <code className="how-card__code">{p.service}</code>
                      <button className="btn" onClick={() => onShow(id)}>
                        Show me
                      </button>
                    </footer>
                  </article>
                );
              })}
          </div>
        </section>
      ))}
    </div>
  );
}
