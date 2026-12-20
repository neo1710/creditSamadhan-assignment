import { useState } from 'react';
import { EmiCalculator } from './components/EmiCalculator';
import './App.css';

const WEB_COMPONENT_SNIPPET = `<!-- Standalone Web Component (Shadow DOM encapsulated) -->
<loan-emi-calculator
  amount="500000"
  rate="10.5"
  tenure="5"
  tenure-unit="years"
></loan-emi-calculator>

<script type="module" src="./loan-emi-calculator.js"></script>`;

export function App() {
  const [showEmbed, setShowEmbed] = useState(false);

  return (
    <div className="page-shell">
      <header className="page-header">
        <div className="page-header-inner">
          <span className="page-kicker">Reusable React + Web Component</span>
          <h1 className="page-heading">Loan EMI Calculator</h1>
          <p className="page-desc">
            Reducing-balance EMI estimator with real-time validation, principal vs. interest
            breakdown, and Shadow DOM packaging.
          </p>
        </div>
      </header>

      <main className="page-main">
        <EmiCalculator />

        <aside className="embed-card" aria-label="Web Component usage">
          <div className="embed-header">
            <p className="embed-title">Use as a native &lt;loan-emi-calculator&gt; Web Component</p>
            <button
              type="button"
              className="embed-toggle"
              aria-expanded={showEmbed}
              onClick={() => setShowEmbed((prev) => !prev)}
            >
              {showEmbed ? 'Hide snippet' : 'Show snippet'}
            </button>
          </div>
          {showEmbed && (
            <pre className="embed-code">
              <code>{WEB_COMPONENT_SNIPPET}</code>
            </pre>
          )}
        </aside>
      </main>

      <footer className="page-footer">
        Calculations use the standard reducing-balance formula (EMI rounded to 2 decimal places).
      </footer>
    </div>
  );
}

export default App;
