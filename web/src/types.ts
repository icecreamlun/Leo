export type ChannelName = 'Google' | 'Meta' | 'TikTok' | 'LinkedIn';

export interface PriorResponse {
  priors: Record<ChannelName, { cpm: [number, number]; ctr: [number, number]; cvr: [number, number] }>;
  citations: Array<{ url: string; title?: string; snippet?: string }>;
  rawAnswer?: string;
}

export type Goal = 'conversions' | 'revenue' | 'cac';


