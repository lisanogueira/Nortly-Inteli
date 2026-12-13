import { z } from 'zod';
import type {
  Essay,
  EssayPrompt,
  EssayReview,
  EssaySummary,
  EssayVersion,
} from '../interfaces/writing-lab.interface';

const criterionKey = z.enum([
  'gramatica',
  'coesao',
  'coerencia',
  'tese',
  'evidencias',
  'perspectivas',
  'storytelling',
]);
const criterionLevel = z.enum(['forte', 'em_desenvolvimento', 'atencao']);

export const essayPromptSchema = z.object({
  id: z.string(),
  kind: z.enum(['autoral', 'gerado']),
  title: z.string(),
  text: z.string(),
  focus: z.string(),
  tips: z.array(z.string()),
}) satisfies z.ZodType<EssayPrompt>;

const reviewSchema = z.object({
  summary: z.string(),
  criteria: z.array(
    z.object({
      key: criterionKey,
      level: criterionLevel,
      observations: z.array(
        z.object({ quote: z.string(), comment: z.string(), question: z.string() }),
      ),
    }),
  ),
  structure: z.array(
    z.object({
      move: z.enum(['gancho', 'conflito', 'acao', 'virada']),
      present: z.boolean(),
      quote: z.string().nullable(),
    }),
  ),
  nextSteps: z.array(z.string()),
}) satisfies z.ZodType<EssayReview>;

const versionSchema = z.object({
  number: z.number(),
  text: z.string(),
  stats: z.object({
    wordCount: z.number(),
    paragraphCount: z.number(),
    sentenceCount: z.number(),
    averageSentenceWords: z.number(),
    longSentences: z.number(),
    withinLimit: z.boolean(),
  }),
  review: reviewSchema.nullable(),
  createdAt: z.string(),
  reviewedAt: z.string().nullable(),
}) satisfies z.ZodType<EssayVersion>;

export const essaySchema = z.object({
  id: z.string(),
  title: z.string(),
  prompt: essayPromptSchema,
  versions: z.array(versionSchema),
  evolution: z.array(
    z.object({
      number: z.number(),
      wordCount: z.number(),
      createdAt: z.string(),
      levels: z.partialRecord(criterionKey, criterionLevel),
    }),
  ),
  lastChanges: z.array(
    z.object({
      key: criterionKey,
      from: criterionLevel,
      to: criterionLevel,
      direction: z.enum(['melhorou', 'piorou', 'manteve']),
    }),
  ),
  disclaimer: z.string(),
}) satisfies z.ZodType<Essay>;

export const promptsResponseSchema = z.object({ prompts: z.array(essayPromptSchema) });

export const essayListSchema = z.object({
  essays: z.array(
    z.object({
      id: z.string(),
      promptId: z.string(),
      title: z.string(),
      updatedAt: z.string(),
      versionCount: z.number(),
      lastWordCount: z.number().nullable(),
    }) satisfies z.ZodType<EssaySummary>,
  ),
});
