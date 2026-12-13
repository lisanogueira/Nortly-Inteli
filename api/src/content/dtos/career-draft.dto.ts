import { z } from 'zod';
import { catalogRules } from '../../config/catalog-rules';

const { text, caps } = catalogRules;

const nullableId = z.string().max(text.id).nullable();
const originId = nullableId.optional();
const amount = (max: number) => z.number().int().min(0).max(max);

const optionSchema = z.object({
  label: z.string().max(text.option),
  correct: z.boolean(),
});

const questionSchema = z.object({
  prompt: z.string().max(text.prompt),
  explanation: z.string().max(text.explanation),
  options: z.array(optionSchema).max(caps.optionsPerQuestion),
});

const taskSchema = z.object({
  originId,
  title: z.string().max(text.taskTitle),
  topic: z.string().max(text.topic),
  headline: z.string().max(text.headline),
  xp: amount(caps.maxXp),
  minutes: amount(caps.maxMinutes),
  readingMinutes: amount(caps.maxMinutes),
  reading: z.array(z.string().max(text.readingParagraph)).max(caps.reading),
  mentorId: nullableId,
  questions: z.array(questionSchema).max(caps.questionsPerTask),
});

const materialSchema = z.object({
  title: z.string().max(text.materialTitle),
  kind: z.enum(['video', 'course', 'article']),
  durationMinutes: amount(caps.maxMinutes),
  source: z.string().max(text.source),
  price: z.enum(['free', 'paid']),
  affiliate: z.boolean(),
  url: z.string().max(text.url),
  partnerId: nullableId,
});

const certificationSchema = z.object({
  name: z.string().max(text.certificationName),
  issuer: z.string().max(text.issuer),
  price: z.enum(['free', 'paid']),
  url: z.string().max(text.url),
});

const recommendationSchema = z.object({
  mentorId: z.string().max(text.id),
  materialTitle: z.string().max(text.materialTitle),
  quote: z.string().max(text.quote),
});

const stageSchema = z.object({
  originId,
  title: z.string().max(text.stageTitle),
  description: z.string().max(text.stageDescription),
  tasks: z.array(taskSchema).max(caps.tasksPerStage),
  materials: z.array(materialSchema).max(caps.materials),
  certifications: z.array(certificationSchema).max(caps.certifications),
  recommendation: recommendationSchema.nullable(),
});

export const careerDraftDocumentSchema = z.object({
  summary: z.string().max(text.summary),
  dayToDay: z.array(z.string().max(text.dayToDayItem)).max(caps.dayToDay),
  stages: z.array(stageSchema).max(caps.stages),
});

export type CareerDraftDocumentInput = z.output<typeof careerDraftDocumentSchema>;

export function emptyDraftContent(): CareerDraftDocumentInput {
  return { summary: '', dayToDay: [], stages: [] };
}
