import { z } from 'zod';

export const overviewDtoSchema = z.object({
  generatedAt: z.string(),
  queues: z.array(
    z.object({
      id: z.enum(['mentorships', 'mentor_trails', 'cases']),
      count: z.number(),
      overdue: z.number(),
      oldestDueAt: z.string().nullable(),
      href: z.string(),
    }),
  ),
  metrics: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      value: z.number().nullish(),
      definition: z.string(),
      period: z.object({ from: z.string(), to: z.string() }).nullish(),
    }),
  ),
  activity: z.array(
    z.object({
      id: z.string(),
      action: z.string(),
      actor: z.object({ id: z.string(), name: z.string() }).nullable(),
      target: z.object({ type: z.string(), id: z.string() }),
      at: z.string(),
    }),
  ),
});

export type OverviewDto = z.infer<typeof overviewDtoSchema>;
