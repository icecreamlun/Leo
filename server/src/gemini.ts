import axios from 'axios';
import { z } from 'zod';
import { ChannelName, PriorsByChannel, PriorResponse } from './types.js';

const CHANNELS: ChannelName[] = ['Google', 'Meta', 'TikTok', 'LinkedIn'];

const PriorSchema = z.object({
  channels: z.record(
    z.enum(CHANNELS as [ChannelName, ...ChannelName[]]),
    z.object({
      cpm: z.object({ min: z.number().positive(), max: z.number().positive() }),
      ctr: z.object({ min: z.number().positive(), max: z.number().positive() }),
      cvr: z.object({ min: z.number().positive(), max: z.number().positive() })
    })
  ),
  citations: z
    .array(
      z.object({
        url: z.string().url(),
        title: z.string().optional(),
        snippet: z.string().optional()
      })
    )
    .default([])
});

function toPriors(record: z.infer<typeof PriorSchema>['channels']): PriorsByChannel {
  const priors = {} as PriorsByChannel;
  for (const ch of CHANNELS) {
    const c = record[ch];
    if (!c) continue;
    priors[ch] = {
      cpm: [c.cpm.min, c.cpm.max],
      ctr: [c.ctr.min, c.ctr.max],
      cvr: [c.cvr.min, c.cvr.max]
    };
  }
  return priors;
}

export async function fetchPriorsFromGemini(companyName: string, goal?: string): Promise<PriorResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not set');

  const system = `You are helping plan paid media budgets across Google, Meta, TikTok, and LinkedIn. Return JSON only. Include ranges for CPM (USD per 1000 impressions), CTR, and CVR appropriate for the described company/goal. Provide citations (URLs) for any numeric claims, ideally recent benchmarks or case studies.`;

  const user = `Company: ${companyName}\nGoal: ${goal ?? 'conversions'}\n\nReturn a compact JSON with this exact shape:\n{\n  "channels": {\n    "Google": {"cpm": {"min": number, "max": number}, "ctr": {"min": number, "max": number}, "cvr": {"min": number, "max": number}},\n    "Meta": {"cpm": {"min": number, "max": number}, "ctr": {"min": number, "max": number}, "cvr": {"min": number, "max": number}},\n    "TikTok": {"cpm": {"min": number, "max": number}, "ctr": {"min": number, "max": number}, "cvr": {"min": number, "max": number}},\n    "LinkedIn": {"cpm": {"min": number, "max": number}, "ctr": {"min": number, "max": number}, "cvr": {"min": number, "max": number}}\n  },\n  "citations": [{"url": string, "title"?: string}]\n}\n\nNumbers should be fractions for CTR/CVR (e.g., 0.02 for 2%). Prefer conservative yet realistic ranges. Only return JSON.`;

  // Try to use the web tool if available; if the API ignores it, the prompt still asks for citations.
  const merged = `${system}\n\n${user}`;
  const body = {
    contents: [
      { role: 'user', parts: [{ text: merged }] }
    ]
  };

  const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent';

  let data: any;
  try {
    ({ data } = await axios.post(url + `?key=${apiKey}`, body, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 20000
    }));
  } catch (err: any) {
    const msg = err?.response?.data ?? err?.message ?? 'Gemini request failed';
    throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
  }

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  let parsed: any;
  try {
    parsed = JSON.parse(text);
  } catch {
    // Attempt to extract a JSON substring
    const match = text.match(/\{[\s\S]*\}/);
    if (match) parsed = JSON.parse(match[0]);
  }

  const safe = PriorSchema.safeParse(parsed);
  if (!safe.success) {
    throw new Error('Failed to parse Gemini prior JSON');
  }

  const priors = toPriors(safe.data.channels);
  return { priors, citations: safe.data.citations, rawAnswer: text };
}


