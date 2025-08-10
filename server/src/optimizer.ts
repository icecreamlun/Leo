import { ChannelName, Constraints, OptimizeRequest, OptimizeResult, PriorsByChannel } from './types.js';

const CHANNELS: ChannelName[] = ['Google', 'Meta', 'TikTok', 'LinkedIn'];

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

function triangularSample(min: number, max: number, mode?: number): number {
  const m = mode ?? (min + max) / 2;
  const u = Math.random();
  const c = (m - min) / (max - min);
  if (u < c) return min + Math.sqrt(u * (max - min) * (m - min));
  return max - Math.sqrt((1 - u) * (max - min) * (max - m));
}

function enumerateAllocations(step: number, constraints?: Constraints): number[][] {
  const parts = Math.round(1 / step);
  const allocations: number[][] = [];

  function valid(alloc: number[]): boolean {
    const sum = alloc.reduce((a, b) => a + b, 0);
    if (Math.abs(sum - 1) > 1e-6) return false;
    if (!constraints) return true;
    const { minPct, maxPct, pinPct } = constraints;
    for (let i = 0; i < CHANNELS.length; i++) {
      const ch = CHANNELS[i];
      const v = alloc[i];
      if (pinPct?.[ch] != null && Math.abs(v - pinPct[ch]!) > 1e-6) return false;
      if (minPct?.[ch] != null && v < minPct[ch]!) return false;
      if (maxPct?.[ch] != null && v > maxPct[ch]!) return false;
    }
    return true;
  }

  for (let a = 0; a <= parts; a++) {
    for (let b = 0; b <= parts - a; b++) {
      for (let c = 0; c <= parts - a - b; c++) {
        const d = parts - a - b - c;
        const alloc = [a, b, c, d].map((x) => x * step);
        if (valid(alloc)) allocations.push(alloc);
      }
    }
  }
  return allocations;
}

function simulateConversionsForAllocation(
  budget: number,
  priors: PriorsByChannel,
  allocation: number[],
  samples: number
) {
  const convs: number[] = [];
  const revenue: number[] = [];
  for (let s = 0; s < samples; s++) {
    let totalConv = 0;
    for (let i = 0; i < CHANNELS.length; i++) {
      const ch = CHANNELS[i];
      const spend = budget * allocation[i];
      const cpm = triangularSample(priors[ch].cpm[0], priors[ch].cpm[1]);
      const ctr = clamp(triangularSample(priors[ch].ctr[0], priors[ch].ctr[1]), 0, 1);
      const cvr = clamp(triangularSample(priors[ch].cvr[0], priors[ch].cvr[1]), 0, 1);
      const impressions = (spend / cpm) * 1000;
      const clicks = impressions * ctr;
      const conversions = clicks * cvr;
      totalConv += conversions;
    }
    convs.push(totalConv);
  }
  convs.sort((x, y) => x - y);
  const p = (q: number) => convs[Math.floor(clamp(q, 0, 0.999) * convs.length)];
  const mean = convs.reduce((a, b) => a + b, 0) / convs.length;
  return { convs, mean, p10: p(0.1), p50: p(0.5), p90: p(0.9) };
}

export function optimize(req: OptimizeRequest): OptimizeResult {
  const step = req.constraints?.step ?? 0.1;
  const mc = req.mcSamples ?? 400;
  const allocations = enumerateAllocations(step, req.constraints);
  let bestIdx = -1;
  let bestScore = -Infinity;
  const cache: { stats: ReturnType<typeof simulateConversionsForAllocation> }[] = [];

  for (let i = 0; i < allocations.length; i++) {
    const alloc = allocations[i];
    const stats = simulateConversionsForAllocation(req.budget, req.priors, alloc, mc);
    cache.push({ stats });
    let score: number;
    if (req.goal === 'conversions') {
      score = stats.p50; // maximize median conversions
    } else if (req.goal === 'revenue') {
      const rpc = req.revenuePerConversion ?? 1;
      score = stats.p50 * rpc; // maximize median revenue
    } else {
      // minimize median CAC, but convert to score (higher better)
      const cac = stats.p50 > 0 ? req.budget / stats.p50 : Number.POSITIVE_INFINITY;
      score = cac === Infinity ? -Infinity : -cac;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  const best = allocations[bestIdx];
  const stats = cache[bestIdx].stats;
  const spend = {
    Google: req.budget * best[0],
    Meta: req.budget * best[1],
    TikTok: req.budget * best[2],
    LinkedIn: req.budget * best[3]
  } as Record<ChannelName, number>;

  const conversions = stats;
  const cacValues = conversions.convs.map((c) => (c > 0 ? req.budget / c : Number.POSITIVE_INFINITY)).sort((a, b) => a - b);
  const cP = (q: number) => cacValues[Math.floor(clamp(q, 0, 0.999) * cacValues.length)];
  const cacMean = cacValues.filter((x) => isFinite(x)).reduce((a, b) => a + b, 0) / cacValues.filter((x) => isFinite(x)).length;

  const rpc = req.revenuePerConversion ?? 1;
  const revenueValues = conversions.convs.map((c) => c * rpc).sort((a, b) => a - b);
  const rP = (q: number) => revenueValues[Math.floor(clamp(q, 0, 0.999) * revenueValues.length)];
  const revenueMean = revenueValues.reduce((a, b) => a + b, 0) / revenueValues.length;

  const objective =
    req.goal === 'conversions'
      ? { name: 'conversions' as const, value: conversions.p50, p10: conversions.p10, p90: conversions.p90 }
      : req.goal === 'revenue'
      ? { name: 'revenue' as const, value: rP(0.5), p10: rP(0.1), p90: rP(0.9) }
      : { name: 'cac' as const, value: cP(0.5), p10: cP(0.1), p90: cP(0.9) };

  return {
    allocation: { Google: best[0], Meta: best[1], TikTok: best[2], LinkedIn: best[3] },
    spend,
    objective,
    metrics: {
      conversions: { mean: conversions.mean, p10: conversions.p10, p50: conversions.p50, p90: conversions.p90 },
      revenue: { mean: revenueMean, p10: rP(0.1), p50: rP(0.5), p90: rP(0.9) },
      cac: { mean: cacMean, p10: cP(0.1), p50: cP(0.5), p90: cP(0.9) }
    },
    gridEvaluations: allocations.length,
    assumptionsUsed: req.priors,
    notes: [
      'Model: funnel (impressions → clicks → conversions), Monte Carlo over CPM/CTR/CVR ranges.',
      `Grid step: ${(step * 100).toFixed(0)}%, samples: ${mc}`
    ]
  };
}


