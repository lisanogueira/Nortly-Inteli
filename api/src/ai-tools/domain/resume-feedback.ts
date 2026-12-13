import { z } from 'zod';

const suggestionBase = {
  id: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  title: z.string(),
  body: z.string(),
};

const jobMatchShape = {
  keywordCoverage: z.number().int().min(0).max(100),
  missingRequired: z.array(z.string()),
  termsToAdopt: z.array(z.object({ from: z.string(), to: z.string() })),
};

function omittable<TSchema extends z.ZodType>(schema: TSchema) {
  return schema.nullish().transform((value) => value ?? null);
}

export const resumeFeedbackSchema = z.object({
  score: z.number().int().min(0).max(100),
  verdict: z.string(),
  suggestions: z
    .array(
      z.object({
        ...suggestionBase,
        quote: z.string().nullable(),
        rewrite: z.string().nullable(),
      }),
    )
    .min(1)
    .max(5),
  gaps: z.array(z.object({ skill: z.string(), stageId: z.string().nullable() })),
  jobMatch: z.object(jobMatchShape).nullable(),
});

export const modelFeedbackSchema = z.object({
  score: z.number().int().min(0).max(100),
  verdict: z.string(),
  suggestions: z
    .array(
      z.object({
        ...suggestionBase,
        quote: omittable(z.string()),
        rewrite: omittable(z.string()),
      }),
    )
    .min(1)
    .max(5),
  gaps: z.array(z.object({ skill: z.string(), stageId: omittable(z.string()) })),
  jobMatch: omittable(z.object(jobMatchShape)),
});

interface GroundableFeedback {
  suggestions: { quote: string | null; rewrite: string | null }[];
  gaps: { stageId: string | null }[];
}

interface GroundingSource {
  resumeText: string;
  linkedinText: string | null;
  stageIds: ReadonlySet<string>;
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function groundFeedback<TFeedback extends GroundableFeedback>(
  feedback: TFeedback,
  source: GroundingSource,
): TFeedback {
  const haystack = normalize(`${source.resumeText}\n${source.linkedinText ?? ''}`);
  return {
    ...feedback,
    suggestions: feedback.suggestions.map((suggestion) => {
      const quote = suggestion.quote === null ? '' : normalize(suggestion.quote);
      const quoted = quote !== '' && haystack.includes(quote);
      return quoted ? suggestion : { ...suggestion, quote: null, rewrite: null };
    }),
    gaps: feedback.gaps.map((gap) => ({
      ...gap,
      stageId: gap.stageId !== null && source.stageIds.has(gap.stageId) ? gap.stageId : null,
    })),
  };
}
