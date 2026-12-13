import { z } from 'zod';

const optionSchema = z.object({ label: z.string(), correct: z.boolean() });

const questionSchema = z.object({
  prompt: z.string(),
  explanation: z.string().default(''),
  options: z.array(optionSchema),
});

const taskSchema = z.object({
  originId: z.string().nullable().optional(),
  title: z.string(),
  topic: z.string().default(''),
  headline: z.string().default(''),
  xp: z.number().default(30),
  minutes: z.number().default(10),
  readingMinutes: z.number().default(5),
  reading: z.array(z.string()).default([]),
  mentorId: z.string().nullable().default(null),
  questions: z.array(questionSchema).default([]),
});

const materialSchema = z.object({
  title: z.string(),
  kind: z.enum(['video', 'course', 'article']).default('article'),
  durationMinutes: z.number().default(10),
  source: z.string().default(''),
  price: z.enum(['free', 'paid']).default('free'),
  affiliate: z.boolean().default(false),
  url: z.string(),
  partnerId: z.string().nullable().default(null),
});

const certificationSchema = z.object({
  name: z.string(),
  issuer: z.string().default(''),
  price: z.enum(['free', 'paid']).default('free'),
  url: z.string(),
});

const recommendationSchema = z.object({
  mentorId: z.string(),
  materialTitle: z.string(),
  quote: z.string(),
});

const stageSchema = z.object({
  originId: z.string().nullable().optional(),
  title: z.string(),
  description: z.string().default(''),
  tasks: z.array(taskSchema).default([]),
  materials: z.array(materialSchema).default([]),
  certifications: z.array(certificationSchema).default([]),
  recommendation: recommendationSchema.nullable().default(null),
});

export const importDocumentSchema = z.object({
  summary: z.string().default(''),
  dayToDay: z.array(z.string()).default([]),
  stages: z.array(stageSchema),
});
