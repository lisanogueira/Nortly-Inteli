import { z } from 'zod';

const secondsPerDay = 86_400;

export const timerBodySchema = z.object({
  activeSeconds: z.number().int().min(0).max(secondsPerDay),
});

export type TimerBody = z.output<typeof timerBodySchema>;

export const timerCompletionSchema = z.object({
  streakCounted: z.boolean(),
  streakDays: z.number(),
  bonusXp: z.number(),
});

export type TimerCompletion = z.output<typeof timerCompletionSchema>;

const activityLevelSchema = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]);

const historyEntrySchema = z.object({
  id: z.string(),
  date: z.string(),
  kind: z.enum(['task', 'timer', 'bonus', 'stage']),
  title: z.string(),
  detail: z.string(),
  xp: z.number(),
});

export type HistoryEntry = z.output<typeof historyEntrySchema>;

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
  history: z.array(historyEntrySchema),
});

export type ProgressOverview = z.output<typeof progressOverviewSchema>;
