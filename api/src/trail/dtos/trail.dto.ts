import { z } from 'zod';

const taskStatusSchema = z.enum(['done', 'current', 'locked']);
const priceSchema = z.enum(['free', 'paid']);
const careerRefSchema = z.object({ id: z.string(), name: z.string() });

export const trailSchema = z.object({
  career: careerRefSchema,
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
      status: taskStatusSchema,
      failedLastAttempt: z.boolean(),
    }),
  ),
});

export type Trail = z.output<typeof trailSchema>;

export const trailCompletionSchema = z.object({
  career: careerRefSchema,
  stagesCount: z.number(),
  tasksCount: z.number(),
});

export type TrailCompletion = z.output<typeof trailCompletionSchema>;

export const careerChoiceSchema = z.object({
  id: z.string(),
  name: z.string(),
  summary: z.string(),
  totalStages: z.number(),
  completedStages: z.number(),
  active: z.boolean(),
});

export const trailCareersSchema = z.object({ careers: z.array(careerChoiceSchema) });

export type TrailCareers = z.output<typeof trailCareersSchema>;

export const switchTrailBodySchema = z.object({ careerId: z.string().min(1).max(64) });

export type SwitchTrailBody = z.output<typeof switchTrailBodySchema>;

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
      status: taskStatusSchema,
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
});

export type StageDetails = z.output<typeof stageDetailsSchema>;

export const okSchema = z.object({ ok: z.boolean() });

export type Ok = z.output<typeof okSchema>;

export const helpedBodySchema = z.object({ helped: z.boolean() });

export type HelpedBody = z.output<typeof helpedBodySchema>;

export const reportRecommendationBodySchema = z
  .object({
    reason: z
      .enum(['spam', 'offensive', 'misinformation', 'inappropriate', 'other'])
      .default('other'),
  })
  .optional();

export type ReportRecommendationBody = z.output<typeof reportRecommendationBodySchema>;
