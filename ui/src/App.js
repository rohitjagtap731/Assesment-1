import logo from './logo.png';
import './App.css';
import { useState } from 'react';

function App() {
  const [formData, setFormData] = useState({
    localSalesCount: '',
    foreignSalesCount: '',
    averageSaleAmount: ''
  });

  const [results, setResults] = useState({
    avalphaTechnologiesCommission: 0,
    competitorCommission: 0
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const MAX_SALES_COUNT = 1_000_000;
  const MAX_AVG_AMOUNT = 1_000_000_000;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const formatCurrency = (value) => {
    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: 'GBP',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(value);
    } catch {
      return `£${Number(value).toFixed(2)}`;
    }
  };

  const parseNumber = (v) => {
    if (v === '' || v === null || v === undefined) return NaN;
    return Number(v);
  };

  const extractNumber = (obj, ...keys) => {
    for (const k of keys) {
      if (obj == null) continue;
      if (Object.prototype.hasOwnProperty.call(obj, k) && obj[k] != null) {
        const n = Number(obj[k]);
        if (!Number.isNaN(n)) return n;
      }
    }
    return 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    const local = parseNumber(formData.localSalesCount);
    const foreign = parseNumber(formData.foreignSalesCount);
    const avg = parseNumber(formData.averageSaleAmount);

    if (!Number.isFinite(local) || !Number.isFinite(foreign) || !Number.isFinite(avg)) {
      setError('Please enter valid numeric values for all fields.');
      return;
    }
    if (local < 0 || foreign < 0 || avg < 0) {
      setError('Inputs must be non-negative.');
      return;
    }
    if (local > MAX_SALES_COUNT || foreign > MAX_SALES_COUNT) {
      setError(`Sales counts must be ≤ ${MAX_SALES_COUNT}.`);
      return;
    }
    if (avg > MAX_AVG_AMOUNT) {
      setError(`Average sale amount must be ≤ ${MAX_AVG_AMOUNT}.`);
      return;
    }

    setIsLoading(true);

    try {
      const payload = {
        localSalesCount: Math.trunc(local),
        foreignSalesCount: Math.trunc(foreign),
        averageSaleAmount: Number(avg)
      };

      const resp = await fetch('https://localhost:5000/api/commission/calculate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!resp.ok) {
        let body = null;
        try { body = await resp.json(); } catch {}
        const message = (body && (body.message || body.Message)) || `Server returned ${resp.status}`;
        throw new Error(message);
      }

      const json = await resp.json();
      const avalphaTotal = extractNumber(
        json,
        'AvalphaTechnologiesCommissionAmount',
        'avalphaTechnologiesCommissionAmount',
        'avalphaTechnologiesCommission',
        'avalphaTechnologiesCommissionAmount'
      );

      const competitorTotal = extractNumber(
        json,
        'CompetitorCommissionAmount',
        'competitorCommissionAmount',
        'competitorCommission'
      );

      const avalphaLocal = extractNumber(json, 'AvalphaLocalAmount', 'avalphaLocalAmount', 'avalphaLocal');
      const avalphaForeign = extractNumber(json, 'AvalphaForeignAmount', 'avalphaForeignAmount', 'avalphaForeign');
      const compLocal = extractNumber(json, 'CompetitorLocalAmount', 'competitorLocalAmount', 'competitorLocal');
      const compForeign = extractNumber(json, 'CompetitorForeignAmount', 'competitorForeignAmount', 'competitorForeign');

      const avalphaFromBreakdown = (avalphaLocal || avalphaForeign) ? (avalphaLocal + avalphaForeign) : null;
      const competitorFromBreakdown = (compLocal || compForeign) ? (compLocal + compForeign) : null;

      const finalAvalpha = avalphaTotal || avalphaFromBreakdown || 0;
      const finalCompetitor = competitorTotal || competitorFromBreakdown || 0;

      setResults({
        avalphaTechnologiesCommission: Number(finalAvalpha),
        competitorCommission: Number(finalCompetitor)
      });

    } catch (err) {
      console.error(err);
      setError(err.message || 'Unexpected error while calculating commission.');
      setResults({ avalphaTechnologiesCommission: 0, competitorCommission: 0 });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <div className="logo-container">
          <img src={logo} className="App-logo" alt="Avalpha Technologies Logo" />
          <h1 className="company-title">Avalpha Technologies</h1>
          <h2 className="app-subtitle">Commission Calculator</h2>
        </div>
      </header>

      <main className="main-content">
        <div className="calculator-container">
          <div className="form-section">
            <h3>Sales Information</h3>
            <form onSubmit={handleSubmit} className="calculator-form" noValidate>
              <div className="form-group">
                <label htmlFor="localSalesCount">Local Sales Count</label>
                <input
                  type="number"
                  id="localSalesCount"
                  name="localSalesCount"
                  value={formData.localSalesCount}
                  onChange={handleInputChange}
                  placeholder="Enter number of local sales"
                  required
                  min="0"
                />
              </div>

              <div className="form-group">
                <label htmlFor="foreignSalesCount">Foreign Sales Count</label>
                <input
                  type="number"
                  id="foreignSalesCount"
                  name="foreignSalesCount"
                  value={formData.foreignSalesCount}
                  onChange={handleInputChange}
                  placeholder="Enter number of foreign sales"
                  required
                  min="0"
                />
              </div>

              <div className="form-group">
                <label htmlFor="averageSaleAmount">Average Sale Amount (£)</label>
                <input
                  type="number"
                  step="0.01"
                  id="averageSaleAmount"
                  name="averageSaleAmount"
                  value={formData.averageSaleAmount}
                  onChange={handleInputChange}
                  placeholder="Enter average sale amount"
                  required
                  min="0"
                />
              </div>

              <button
                type="submit"
                className={`calculate-btn ${isLoading ? 'loading' : ''}`}
                disabled={isLoading}
              >
                {isLoading ? 'Calculating...' : 'Calculate Commission'}
              </button>
            </form>

            {error && <div className="error-msg" role="alert" style={{ color: 'crimson', marginTop: 12 }}>{error}</div>}
          </div>

          <div className="results-section">
            <h3>Commission Results</h3>
            <div className="results-grid">
              <div className="result-card avalpha-card">
                <div className="result-header">
                  <h4>Avalpha Technologies</h4>
                  <span className="commission-rates">Local: 20% | Foreign: 35%</span>
                </div>
                <div className="result-amount">
                  {formatCurrency(results.avalphaTechnologiesCommission)}
                </div>
              </div>

              <div className="result-card competitor-card">
                <div className="result-header">
                  <h4>Competitor</h4>
                  <span className="commission-rates">Local: 2% | Foreign: 7.55%</span>
                </div>
                <div className="result-amount">
                  {formatCurrency(results.competitorCommission)}
                </div>
              </div>
            </div>

            {(results.avalphaTechnologiesCommission > 0 || results.competitorCommission > 0) && (
              <div className="advantage-indicator">
                <p className="advantage-text">
                  Avalpha Technologies advantage:&nbsp;
                  <strong>{formatCurrency(results.avalphaTechnologiesCommission - results.competitorCommission)}</strong>
                </p>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="App-footer">
        <p>&copy; 2025 Avalpha Technologies. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;