import { useEffect, useState } from 'react';
import { api } from './api/client';
import { patternOrder, patterns } from './patterns/patterns';
import { PatternLensContext } from './patterns/PatternTag';
import { CompareView } from './views/CompareView';
import { RunView } from './views/RunView';

type View = 'run' | 'compare';
type Backend = 'checking' | 'online' | 'offline';

function useBackendStatus(): Backend {
  const [status, setStatus] = useState<Backend>('checking');
  useEffect(() => {
    let alive = true;
    const check = () =>
      api
        .listRuns()
        .then(() => alive && setStatus('online'))
        .catch(() => alive && setStatus('offline'));
    check();
    const timer = setInterval(check, 10000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);
  return status;
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden>
      <rect width="32" height="32" rx="7" fill="var(--ink)" />
      <g fill="#3A4A57">
        <rect x="5" y="5" width="9" height="9" rx="1.5" />
        <rect x="18" y="5" width="9" height="9" rx="1.5" />
        <rect x="5" y="18" width="9" height="9" rx="1.5" />
        <rect x="18" y="18" width="9" height="9" rx="1.5" />
      </g>
      <path d="M9.5 16H16V22.5" fill="none" stroke="var(--scooter)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9.5" cy="16" r="2.6" fill="var(--scooter)" />
      <circle cx="16" cy="22.5" r="2.6" fill="#fff" />
    </svg>
  );
}

export default function App() {
  const [view, setView] = useState<View>('run');
  const [lens, setLens] = useState(false);
  const backend = useBackendStatus();

  return (
    <PatternLensContext.Provider value={lens}>
    <div className={`app${lens ? ' app--lens' : ''}`}>
      <header className="topbar">
        <div className="brand">
          <Logo />
          <span className="brand__name">Courier Dispatch</span>
          <span className="brand__city">Chișinău simulation</span>
        </div>

        <nav className="nav" aria-label="Views">
          <button className={view === 'run' ? 'is-selected' : ''} aria-current={view === 'run' ? 'page' : undefined} onClick={() => setView('run')}>
            Live run
          </button>
          <button
            className={view === 'compare' ? 'is-selected' : ''}
            aria-current={view === 'compare' ? 'page' : undefined}
            onClick={() => setView('compare')}
          >
            Compare strategies
          </button>
        </nav>

        <label className="lens-toggle">
          <input type="checkbox" checked={lens} onChange={(e) => setLens(e.target.checked)} />
          <span className="lens-toggle__switch" aria-hidden />
          Show design patterns
        </label>

        <span className={`backend backend--${backend}`} title="Connection to the API gateway">
          {backend === 'online' && 'Backend online'}
          {backend === 'offline' && 'Backend offline'}
          {backend === 'checking' && 'Checking backend…'}
        </span>
      </header>

      {lens && (
        <div className="lens-strip" role="note">
          <p>
            Magenta tags mark the design pattern behind each part of the screen. Click one to see the class and the problem
            it solves.
          </p>
          <ul>
            {(['Creational', 'Structural', 'Behavioral'] as const).map((category) => (
              <li key={category}>
                <span className="lens-strip__category">{category}</span>
                {patternOrder
                  .filter((id) => patterns[id].category === category)
                  .map((id) => patterns[id].name)
                  .join(', ')}
              </li>
            ))}
          </ul>
        </div>
      )}

      <main className="main">
        {/* Both views stay mounted so a running simulation keeps streaming while you compare. */}
        <div hidden={view !== 'run'}>
          <RunView active={view === 'run'} />
        </div>
        <div hidden={view !== 'compare'}>
          <CompareView />
        </div>
      </main>
    </div>
    </PatternLensContext.Provider>
  );
}
