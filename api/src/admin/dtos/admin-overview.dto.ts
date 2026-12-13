import { z } from 'zod';

export const overviewSchema = z.strictObject({
  generatedAt: z.string(),
  queues: z.array(
    z.strictObject({
      id: z.enum(['mentorships', 'mentor_trails', 'cases']),
      count: z.number(),
      overdue: z.number(),
      oldestDueAt: z.string().nullable(),
      href: z.string(),
    }),
  ),
  metrics: z.array(
    z.strictObject({
      id: z.string(),
      label: z.string(),
      value: z.number(),
      definition: z.string(),
      period: z.strictObject({ from: z.string(), to: z.string() }),
    }),
  ),
  activity: z.array(
    z.strictObject({
      id: z.string(),
      action: z.string(),
      actor: z.strictObject({ id: z.string(), name: z.string() }).nullable(),
      target: z.strictObject({ type: z.string(), id: z.string() }),
      at: z.string(),
    }),
  ),
});

export type Overview = z.output<typeof overviewSchema>;
