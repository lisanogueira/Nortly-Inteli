import { z } from 'zod';
import type { ProgressOverview, TimerCompletion } from '../interfaces/progress.interface';

const activityLevelSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);

export const progressOverviewSchema = z.object({
  today: z.string(),
  xp: z.object({
    total: z.number(),
    level: z.number(),
    progressPercent: z.number(),
    toNextLevel: z.number(),
  }),
  streak: z.object({ current: z.number(), record: z.number(), countedToday: z.boolean() }),
  activity: z.array(activityLevelSchema),
  bonus: z.object({
    xp: z.number(),
    everyDays: z.number(),
    received: z.boolean(),
    daysToNext: z.number(),
  }),
  timerMinutes: z.number(),
  history: z.array(
    z.object({
      id: z.string(),
      date: z.string(),
      kind: z.enum(['task', 'timer', 'bonus', 'stage']),
      title: z.string(),
      detail: z.string(),
      xp: z.number(),
    }),
  ),
}) satisfies z.ZodType<ProgressOverview>;

export const timerCompletionSchema = z.object({
  streakCounted: z.boolean(),
  streakDays: z.number(),
  bonusXp: z.number(),
}) satisfies z.ZodType<TimerCompletion>;
