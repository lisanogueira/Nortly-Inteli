import { z } from 'zod';
import type { StageDetails } from '../interfaces/stage.interface';

const priceSchema = z.enum(['free', 'paid']);

export const stageDetailsSchema = z.object({
  id: z.string(),
  index: z.number(),
  title: z.string(),
  careerName: z.string(),
  tasksDone: z.number(),
  tasksTotal: z.number(),
  xpSoFar: z.number(),
  tasks: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      xp: z.number(),
      minutes: z.number(),
      status: z.enum(['done', 'current', 'locked']),
    }),
  ),
  materials: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      kind: z.enum(['video', 'course', 'article']),
      durationMinutes: z.number(),
      source: z.string(),
      price: priceSchema,
      affiliate: z.boolean(),
      url: z.string(),
    }),
  ),
  certifications: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      issuer: z.string(),
      price: priceSchema,
      url: z.string(),
    }),
  ),
  recommendation: z
    .object({
      mentorName: z.string(),
      materialTitle: z.string(),
      quote: z.string(),
      helpedCount: z.number(),
      helpedByMe: z.boolean(),
      reported: z.boolean(),
    })
    .nullable(),
}) satisfies z.ZodType<StageDetails>;

export const okSchema = z.object({ ok: z.boolean() });
