import { useMemo, useState } from 'react';
import { ChannelName, PriorResponse } from '../types';

type Props = {
  priors: PriorResponse['priors'] | null;
  citations: PriorResponse['citations'];
  canRun: boolean;
  optimizing: boolean;
  onRun: (overrides: { priors?: any; constraints?: any; minPct?: Partial<Record<ChannelName, number>> }) => void;
};

const CHANNELS: ChannelName[] = ['Google', 'Meta', 'TikTok', 'LinkedIn'];

export default function AssumptionsPanel({ priors, citations, canRun, optimizing, onRun }: Props) {
  const [local, setLocal] = useState(() => priors);
  const [minLinkedIn, setMinLinkedIn] = useState(0);
  const [step, setStep] = useState(0.1);

  // keep local in sync when priors load
  useMemo(() => setLocal(priors), [priors]);

  function updateRange(channel: ChannelName, key: 'cpm' | 'ctr' | 'cvr', index: 0 | 1, value: number) {
    if (!local) return;
    const copy: any = { ...local, [channel]: { ...local[channel], [key]: [...local[channel][key]] } };
    copy[channel][key][index] = value;
    setLocal(copy);
  }

  function run() {
    const minPct: Partial<Record<ChannelName, number>> = {};
    if (minLinkedIn > 0) minPct['LinkedIn'] = minLinkedIn;
    onRun({ priors: local ?? undefined, constraints: { step }, minPct });
  }

  return (
    <div className="card">
      <h3>Assumptions</h3>
      {!priors && <div className="muted">Fetch benchmarks to populate priors.</div>}
      {local && (
        <div>
          <div className="grid">
            {CHANNELS.map((ch) => (
              <div key={ch} className="card" style={{ padding: 12 }}>
                <div style={{ fontWeight: 600, marginBottom: 8 }}>{ch}</div>
                <div className="row">
                  <label style={{ width: 60 }}>CPM</label>
                  <input
                    type="number"
                    step={0.5}
                    value={local[ch].cpm[0]}
                    onChange={(e) => updateRange(ch, 'cpm', 0 as const, Number(e.target.value))}
                    style={{ width: 80 }}
                  />
                  <span>–</span>
                  <input
                    type="number"
                    step={0.5}
                    value={local[ch].cpm[1]}
                    onChange={(e) => updateRange(ch, 'cpm', 1 as const, Number(e.target.value))}
                    style={{ width: 80 }}
                  />
                </div>
                <div className="row">
                  <label style={{ width: 60 }}>CTR</label>
                  <input
                    type="number"
                    step={0.001}
                    value={local[ch].ctr[0]}
                    onChange={(e) => updateRange(ch, 'ctr', 0 as const, Number(e.target.value))}
                    style={{ width: 80 }}
                  />
                  <span>–</span>
                  <input
                    type="number"
                    step={0.001}
                    value={local[ch].ctr[1]}
                    onChange={(e) => updateRange(ch, 'ctr', 1 as const, Number(e.target.value))}
                    style={{ width: 80 }}
                  />
                </div>
                <div className="row">
                  <label style={{ width: 60 }}>CVR</label>
                  <input
                    type="number"
                    step={0.001}
                    value={local[ch].cvr[0]}
                    onChange={(e) => updateRange(ch, 'cvr', 0 as const, Number(e.target.value))}
                    style={{ width: 80 }}
                  />
                  <span>–</span>
                  <input
                    type="number"
                    step={0.001}
                    value={local[ch].cvr[1]}
                    onChange={(e) => updateRange(ch, 'cvr', 1 as const, Number(e.target.value))}
                    style={{ width: 80 }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="spacer" />
          <div className="row">
            <label>Min LinkedIn %</label>
            <input type="number" step={0.05} min={0} max={1} value={minLinkedIn} onChange={(e) => setMinLinkedIn(Number(e.target.value))} />
            <label>Grid step</label>
            <input type="number" step={0.05} min={0.05} max={0.5} value={step} onChange={(e) => setStep(Number(e.target.value))} />
            <button onClick={run} disabled={!canRun || optimizing}>{optimizing ? 'Computing…' : 'Recompute'}</button>
          </div>

          <div className="spacer" />
          <div>
            <div style={{ fontWeight: 600 }}>Citations</div>
            <ul>
              {citations.map((c, i) => (
                <li key={i} className="muted">
                  <a href={c.url} target="_blank" rel="noreferrer">
                    {c.title ?? c.url}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}


