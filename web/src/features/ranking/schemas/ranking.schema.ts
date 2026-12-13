import { z } from 'zod';
import type { WeeklyRanking } from '../interfaces/ranking.interface';

const rankingEntrySchema = z.object({
  position: z.number(),
  nickname: z.string(),
  xp: z.number(),
  isMe: z.boolean(),
});

export const weeklyRankingSchema = z.object({
  resetsAt: z.string(),
  resetsInDays: z.number(),
  top: z.array(rankingEntrySchema),
  me: rankingEntrySchema,
  target: z.object({ position: z.number(), xpNeeded: z.number() }).nullable(),
  nextTaskXp: z.number().nullable(),
}) satisfies z.ZodType<WeeklyRanking>;
