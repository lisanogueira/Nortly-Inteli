import { z } from 'zod';

const optionSchema = z.looseObject({ label: z.string(), correct: z.boolean() });

const questionSchema = z.looseObject({
  prompt: z.string(),
  explanation: z.string(),
  options: z.array(optionSchema),
});

const taskSchema = z.looseObject({
  originId: z.string().nullable().optional(),
  title: z.string(),
  topic: z.string(),
  headline: z.string(),
  xp: z.number(),
  minutes: z.number(),
  readingMinutes: z.number(),
  reading: z.array(z.string()),
  mentorId: z.string().nullable(),
  questions: z.array(questionSchema),
});

const materialSchema = z.looseObject({
  title: z.string(),
  kind: z.enum(['video', 'course', 'article']),
  durationMinutes: z.number(),
  source: z.string(),
  price: z.enum(['free', 'paid']),
  affiliate: z.boolean(),
  url: z.string(),
  partnerId: z.string().nullable(),
});

const certificationSchema = z.looseObject({
  name: z.string(),
  issuer: z.string(),
  price: z.enum(['free', 'paid']),
  url: z.string(),
});

const recommendationSchema = z.looseObject({
  mentorId: z.string(),
  materialTitle: z.string(),
  quote: z.string(),
});

const stageSchema = z.looseObject({
  originId: z.string().nullable().optional(),
  title: z.string(),
  description: z.string(),
  tasks: z.array(taskSchema),
  materials: z.array(materialSchema),
  certifications: z.array(certificationSchema),
  recommendation: recommendationSchema.nullable(),
});

export const draftDocumentSchema = z.looseObject({
  summary: z.string(),
  dayToDay: z.array(z.string()),
  stages: z.array(stageSchema),
});

export const issueSchema = z.object({
  path: z.array(z.union([z.string(), z.number()])),
  code: z.string(),
  message: z.string(),
});

export const draftViewSchema = z.object({
  id: z.string(),
  careerId: z.string(),
  basedOnRevisionId: z.string().nullable(),
  sourceMentorTrailId: z.string().nullable(),
  content: draftDocumentSchema,
  version: z.number(),
  updatedAt: z.string(),
  updatedBy: z.object({ id: z.string(), name: z.string().nullable() }),
  issues: z.array(issueSchema),
});

export const stalePayloadSchema = z.object({
  currentVersion: z.number(),
  status: z.string().optional(),
});

const previewOptionSchema = z.looseObject({ label: z.string() });

const previewQuestionSchema = z.looseObject({
  prompt: z.string(),
  explanation: z.string().optional(),
  options: z.array(previewOptionSchema),
});

const previewTaskSchema = z.looseObject({
  number: z.number().optional(),
  title: z.string(),
  topic: z.string().optional(),
  headline: z.string().optional(),
  xp: z.number().optional(),
  reading: z.array(z.string()).optional(),
  questions: z.array(previewQuestionSchema).optional(),
});

const previewStageSchema = z.looseObject({
  number: z.number().optional(),
  title: z.string(),
  description: z.string().optional(),
  tasks: z.array(previewTaskSchema),
});

export const careerPreviewSchema = z.looseObject({
  summary: z.string().optional(),
  stages: z.array(previewStageSchema),
});

export const publishBlockedSchema = z.object({ issues: z.array(issueSchema) });

export const publishFormSchema = z.object({ note: z.string().trim().max(500) });

export type PublishForm = z.infer<typeof publishFormSchema>;
