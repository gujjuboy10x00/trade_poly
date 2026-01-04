import { z } from 'zod';

export const traderSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid Ethereum address'),
  name: z.string().optional(),
  multiplier: z.number().min(0.1).max(10),
  enabled: z.boolean(),
});

export const configSchema = z.object({
  bankroll: z.number().min(1),
  riskPerTrade: z.number().min(0.01),
  tradeMultiplier: z.number().min(0.1).max(10),
  maxOpenPositions: z.number().min(1).max(50),
  maxTotalExposurePct: z.number().min(0.01).max(1),
  dailyStopLoss: z.number().max(0),
  dailyProfitGoal: z.number().min(0),
});

export type TraderInput = z.infer<typeof traderSchema>;
export type ConfigInput = z.infer<typeof configSchema>;

