import { useMemo, useState } from 'react';
import axios from 'axios';
import { ChannelName, Goal, PriorResponse } from './types';
import AssumptionsPanel from './components/AssumptionsPanel';
import Results from './components/Results';

const CHANNELS: ChannelName[] = ['Google', 'Meta', 'TikTok', 'LinkedIn'];
const API = 'http://localhost:8787';

export default function App() {
  const [company, setCompany] = useState('Acme SaaS');
  const [budget, setBudget] = useState(5000);
  const [goal, setGoal] = useState<Goal>('conversions');
  const [revenuePerConv, setRevenuePerConv] = useState(1000);
  const [priors, setPriors] = useState<PriorResponse['priors'] | null>(null);
  const [citations, setCitations] = useState<PriorResponse['citations']>([]);
  const [loading, setLoading] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [result, setResult] = useState<any>(null);

  async function fetchPriors() {
    setLoading(true);
    setResult(null);
    try {
      const { data } = await axios.post(`${API}/api/prior`, { companyName: company, goal });
      setPriors(data.priors);
      setCitations(data.citations);
    } catch (e: any) {
      alert('Failed to fetch priors: ' + (e.response?.data?.error ?? e.message));
    } finally {
      setLoading(false);
    }
  }

  async function runOptimize(overrides?: any) {
    if (!priors) {
      alert('Fetch priors first');
      return;
    }
    setOptimizing(true);
    try {
      const payload = {
        budget,
        goal,
        priors: overrides?.priors ?? priors,
        constraints: overrides?.constraints ?? { minPct: overrides?.minPct },
        revenuePerConversion: goal === 'revenue' ? revenuePerConv : undefined,
        mcSamples: 400
      };
      const { data } = await axios.post(`${API}/api/optimize`, payload);
      setResult(data);
    } catch (e: any) {
      alert('Optimization failed: ' + (e.response?.data?.error ?? e.message));
    } finally {
      setOptimizing(false);
    }
  }

  const canOptimize = !!priors && budget > 0;

  return (
    <div className="container">
      <div className="card">
        <h2>LeoAds Budget Brain</h2>
        <div className="row">
          <input style={{ flex: 2 }} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company name" />
          <input
            style={{ width: 160 }}
            type="number"
            value={budget}
            min={100}
            step={100}
            onChange={(e) => setBudget(Number(e.target.value))}
            placeholder="Monthly budget ($)"
          />
          <select value={goal} onChange={(e) => setGoal(e.target.value as Goal)}>
            <option value="conversions">Conversions</option>
            <option value="revenue">Revenue</option>
            <option value="cac">CAC</option>
          </select>
          {goal === 'revenue' && (
            <input
              style={{ width: 200 }}
              type="number"
              value={revenuePerConv}
              min={1}
              step={10}
              onChange={(e) => setRevenuePerConv(Number(e.target.value))}
              placeholder="Revenue per conversion ($)"
            />
          )}
          <button onClick={fetchPriors} disabled={loading}>
            {loading ? 'Fetching…' : 'Fetch Benchmarks'}
          </button>
        </div>
        <div className="spacer" />
        <div className="muted">Enter a company and goal, fetch CPM/CTR/CVR ranges with citations, then compute an allocation.</div>
      </div>

      <AssumptionsPanel
        priors={priors}
        citations={citations}
        onRun={(overrides) => runOptimize(overrides)}
        canRun={canOptimize}
        optimizing={optimizing}
      />

      <Results result={result} budget={budget} />
    </div>
  );
}


