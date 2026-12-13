import { z } from 'zod';
import type { Attempt, AttemptSummary } from '../interfaces/simulado.interface';

const area = z.enum([
  'aritmetica',
  'algebra',
  'combinatoria',
  'conjuntos',
  'estatistica',
  'funcoes',
  'funcoes-elementares',
  'geometria-analitica',
  'geometria-espacial',
  'geometria-plana',
  'matrizes',
  'probabilidade',
  'raciocinio-logico',
  'sequencias',
  'sistemas-lineares',
  'trigonometria',
  'vetores',
]);

const question = z.object({ id: z.string(), prompt: z.string(), options: z.array(z.string()) });

const report = z.object({
  score: z.number(),
  blocks: z.array(
    z.object({
      number: z.number(),
      difficulty: z.number(),
      total: z.number(),
      answered: z.number(),
      correct: z.number(),
      counted: z.number(),
      discarded: z.boolean(),
      penalty: z.boolean(),
      submitted: z.boolean(),
      points: z.number(),
    }),
  ),
  areas: z.array(z.object({ area, correct: z.number(), total: z.number() })),
  recommendedStages: z.array(z.string()),
  review: z.array(
    question.extend({
      block: z.number(),
      area,
      choice: z.number().nullable(),
      correct: z.number(),
      discarded: z.boolean(),
      explanation: z.string(),
    }),
  ),
});

export const attemptSchema = z.discriminatedUnion('status', [
  z.object({
    id: z.string(),
    status: z.literal('running'),
    startedAt: z.string(),
    deadlineAt: z.string(),
    durationMs: z.number(),
    block: z.object({ number: z.number(), total: z.number(), questions: z.array(question) }),
  }),
  z.object({
    id: z.string(),
    status: z.literal('finished'),
    startedAt: z.string(),
    finishedAt: z.string(),
    report,
  }),
]) satisfies z.ZodType<Attempt>;

export const attemptListSchema = z.object({
  attempts: z.array(
    z.object({
      id: z.string(),
      startedAt: z.string(),
      finishedAt: z.string().nullable(),
      score: z.number().nullable(),
    }) satisfies z.ZodType<AttemptSummary>,
  ),
});
