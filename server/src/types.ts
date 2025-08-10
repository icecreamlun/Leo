export type ChannelName = 'Google' | 'Meta' | 'TikTok' | 'LinkedIn';

export interface Range {
  0: number; // min
  1: number; // max
}

export interface ChannelPriors {
  cpm: Range; // USD per 1000 impressions
  ctr: Range; // fraction (0..1)
  cvr: Range; // fraction (0..1)
}

export type PriorsByChannel = Record<ChannelName, ChannelPriors>;

export interface Constraints {
  minPct?: Partial<Record<ChannelName, number>>; // 0..1
  maxPct?: Partial<Record<ChannelName, number>>; // 0..1
  pinPct?: Partial<Record<ChannelName, number>>; // 0..1 exact
  step?: number; // default 0.1 (10%)
}

export type Goal = 'conversions' | 'revenue' | 'cac';

export interface OptimizeRequest {
  budget: number;
  goal: Goal;
  priors: PriorsByChannel;
  revenuePerConversion?: number; // if goal is revenue
  constraints?: Constraints;
  mcSamples?: number; // default 400
}

export interface OptimizeResult {
  allocation: Record<ChannelName, number>; // fraction 0..1
  spend: Record<ChannelName, number>; // dollars
  objective: { name: Goal; value: number; p10?: number; p90?: number };
  metrics: {
    conversions: { mean: number; p10: number; p50: number; p90: number };
    revenue?: { mean: number; p10: number; p50: number; p90: number };
    cac: { mean: number; p10: number; p50: number; p90: number };
  };
  gridEvaluations: number;
  assumptionsUsed: PriorsByChannel;
  notes: string[];
}

export interface PriorResponse {
  priors: PriorsByChannel;
  citations: Array<{ url: string; title?: string; snippet?: string }>;
  rawAnswer?: string;
}


