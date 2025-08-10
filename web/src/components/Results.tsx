import { ChannelName } from '../types';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

type Props = {
  result: any;
  budget: number;
};

const CHANNELS: ChannelName[] = ['Google', 'Meta', 'TikTok', 'LinkedIn'];

export default function Results({ result, budget }: Props) {
  if (!result) return null;

  const data = CHANNELS.map((ch) => ({ channel: ch, percent: Math.round(result.allocation[ch] * 100), spend: Math.round(result.spend[ch]) }));

  return (
    <div className="card">
      <h3>Recommended split</h3>
      <div className="row">
        <div style={{ flex: 1, minWidth: 360 }}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data} margin={{ left: 12, right: 12 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#223" />
              <XAxis dataKey="channel" stroke="#aac" />
              <YAxis yAxisId="left" orientation="left" stroke="#aac" />
              <YAxis yAxisId="right" orientation="right" stroke="#aac" />
              <Tooltip />
              <Legend />
              <Bar yAxisId="left" dataKey="percent" name="Percent %" fill="#7aa2ff" />
              <Bar yAxisId="right" dataKey="spend" name="Spend $" fill="#9cd67b" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ flex: 1, minWidth: 320 }}>
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th>p10</th>
                <th>p50</th>
                <th>p90</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Conversions</td>
                <td>{result.metrics.conversions.p10.toFixed(2)}</td>
                <td>{result.metrics.conversions.p50.toFixed(2)}</td>
                <td>{result.metrics.conversions.p90.toFixed(2)}</td>
              </tr>
              {result.metrics.revenue && (
                <tr>
                  <td>Revenue ($)</td>
                  <td>{result.metrics.revenue.p10.toFixed(2)}</td>
                  <td>{result.metrics.revenue.p50.toFixed(2)}</td>
                  <td>{result.metrics.revenue.p90.toFixed(2)}</td>
                </tr>
              )}
              <tr>
                <td>CAC ($)</td>
                <td>{result.metrics.cac.p10.toFixed(2)}</td>
                <td>{result.metrics.cac.p50.toFixed(2)}</td>
                <td>{result.metrics.cac.p90.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
          <div className="spacer" />
          <div className="muted">Grid evaluated: {result.gridEvaluations}, Budget: ${budget.toLocaleString()}</div>
          <div className="spacer" />
          <div>
            <div style={{ fontWeight: 600 }}>Why this split</div>
            <ul>
              {result.notes.map((n: string, i: number) => (
                <li key={i} className="muted">{n}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}


