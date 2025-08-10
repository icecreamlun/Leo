import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import { fetchPriorsFromGemini } from './gemini.js';
import { optimize } from './optimizer.js';
import { ChannelName, OptimizeRequest, PriorResponse } from './types.js';

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(cors());

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/prior', async (req, res) => {
  const schema = z.object({ companyName: z.string().min(1), goal: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.message });
  try {
    const data: PriorResponse = await fetchPriorsFromGemini(parsed.data.companyName, parsed.data.goal);
    res.json(data);
  } catch (e: any) {
    res.status(500).json({ error: e.message ?? 'Failed to fetch priors' });
  }
});

app.post('/api/optimize', (req, res) => {
  try {
    const result = optimize(req.body as OptimizeRequest);
    res.json(result);
  } catch (e: any) {
    res.status(400).json({ error: e.message ?? 'Optimization error' });
  }
});

const port = Number(process.env.PORT || 8787);
app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});


