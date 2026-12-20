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

  const handleToggleEmbed = () => {
    setShowEmbed((prev) => !prev);
    const el = document.getElementById('embed-snippet-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  return (
    <div className="page-shell">
      <nav className="page-nav" aria-label="Primary">
        <div className="page-nav-inner">
          <div className="brand-mark">
            <span className="brand-icon" aria-hidden="true">
              <span className="brand-icon-inner">₹</span>
            </span>
            <span className="brand-text">
              <span className="brand-name">
                CREDIT <span>SAMADHAAN</span>
              </span>
              <span className="brand-tag">Loan EMI Calculator</span>
            </span>
          </div>

          <div className="nav-actions">
            <a className="nav-pill-outline" href="#calculator">
              Calculator
            </a>
            <button
              type="button"
              className="nav-pill-green"
              onClick={handleToggleEmbed}
            >
              {showEmbed ? 'Hide Embed Code' : 'Embed Component'}
            </button>
          </div>
        </div>
      </nav>

      <header className="page-header">
        <div className="page-header-inner">
          <span className="page-kicker">Loan Planning Tool · Web Component</span>
          <h1 className="page-heading">Loan EMI Calculator</h1>
          <p className="page-desc">
            Calculate your monthly EMI and total interest with real-time validation, built in React
            and packaged as a standalone &lt;loan-emi-calculator&gt; web component.
          </p>
        </div>
      </header>

      <main className="page-main" id="calculator">
        <EmiCalculator />

        <aside
          id="embed-snippet-section"
          className="embed-card"
          aria-label="Web Component usage"
        >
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
        Calculations use the standard reducing-balance formula · EMI rounded to 2 decimal places.
      </footer>
    </div>
  );
}

export default App;
