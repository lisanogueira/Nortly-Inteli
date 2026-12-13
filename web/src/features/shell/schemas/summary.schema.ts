import { z } from 'zod';
import type { ShellSummary } from '../interfaces/summary.interface';

const rankingEntrySchema = z.object({
  position: z.number(),
  nickname: z.string(),
  xp: z.number(),
});

export const shellSummarySchema = z.object({
  user: z.object({ name: z.string(), avatarUrl: z.string().nullable() }),
  career: z.object({ id: z.string(), name: z.string() }),
  streak: z.object({ current: z.number(), record: z.number(), atRisk: z.boolean() }),
  xp: z.object({
    total: z.number(),
    weekly: z.number(),
    level: z.number(),
    progressPercent: z.number(),
    toNextLevel: z.number(),
  }),
  nextTask: z
    .object({ id: z.string(), headline: z.string(), minutes: z.number(), xp: z.number() })
    .nullable(),
  studyRoom: z
    .object({ id: z.string(), name: z.string(), time: z.string(), participants: z.number() })
    .nullable(),
  ranking: z.object({ top: z.array(rankingEntrySchema), me: rankingEntrySchema }),
  plan: z.object({ tier: z.enum(['free', 'paid']), aiMonthlyLimit: z.number() }),
  unreadNotifications: z.number(),
}) satisfies z.ZodType<ShellSummary>;
