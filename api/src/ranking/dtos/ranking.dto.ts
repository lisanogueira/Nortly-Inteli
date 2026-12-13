import { z } from 'zod';

export const weekQuerySchema = z.enum(['current', 'last']).default('current');

export type WeekQuery = z.output<typeof weekQuerySchema>;

export const invalidWeekFailure = { code: 'invalid_query', message: 'Invalid week' };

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
});

export type WeeklyRanking = z.output<typeof weeklyRankingSchema>;
