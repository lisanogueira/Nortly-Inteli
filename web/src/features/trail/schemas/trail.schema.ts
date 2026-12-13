import { z } from 'zod';
import type { Trail, TrailCareer, TrailCompletion } from '../interfaces/trail.interface';

export const trailSchema = z.object({
  career: z.object({ id: z.string(), name: z.string() }),
  stage: z
    .object({
      id: z.string(),
      index: z.number(),
      total: z.number(),
      title: z.string(),
      description: z.string(),
      tasksDone: z.number(),
      tasksTotal: z.number(),
    })
    .nullable(),
  nextStage: z.object({ index: z.number(), bonusXp: z.number() }).nullable(),
  tasks: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      xp: z.number(),
      minutes: z.number(),
      status: z.enum(['done', 'current', 'locked']),
      failedLastAttempt: z.boolean(),
    }),
  ),
}) satisfies z.ZodType<Trail>;

export const trailCompletionSchema = z.object({
  career: z.object({ id: z.string(), name: z.string() }),
  stagesCount: z.number(),
  tasksCount: z.number(),
}) satisfies z.ZodType<TrailCompletion>;

export const trailCareerSchema = z.object({
  id: z.string(),
  name: z.string(),
  summary: z.string(),
  totalStages: z.number(),
  completedStages: z.number(),
  active: z.boolean(),
}) satisfies z.ZodType<TrailCareer>;

export const trailCareersSchema = z.object({ careers: z.array(trailCareerSchema) });
