import { z } from 'zod';
import { productRules } from '../../config/product-rules';

const toolUsageSchema = z.object({ used: z.number(), remaining: z.number() });

export const aiUsageSchema = z.object({
  tier: z.enum(['free', 'paid']),
  limit: z.number(),
  resume: toolUsageSchema,
  interview: toolUsageSchema,
});

export type AiUsageResponse = z.output<typeof aiUsageSchema>;

export const suggestionSchema = z.object({
  id: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  title: z.string(),
  body: z.string(),
});

const resumeSuggestionSchema = suggestionSchema.extend({
  quote: z.string().nullable(),
  rewrite: z.string().nullable(),
});

export const resumeAnalysisSchema = z.object({
  id: z.string(),
  score: z.number(),
  verdict: z.string().nullable(),
  suggestions: z.array(resumeSuggestionSchema),
  gaps: z.array(z.object({ skill: z.string(), stageId: z.string().nullable() })),
  jobMatch: z
    .object({
      keywordCoverage: z.number(),
      missingRequired: z.array(z.string()),
      termsToAdopt: z.array(z.object({ from: z.string(), to: z.string() })),
    })
    .nullable(),
  atsChecks: z.array(
    z.object({
      id: z.enum(['email', 'phone', 'sections', 'length']),
      ok: z.boolean(),
      message: z.string(),
    }),
  ),
  previousScore: z.number().nullable(),
  withJobDescription: z.boolean(),
  createdAt: z.string(),
});

export type ResumeAnalysisView = z.output<typeof resumeAnalysisSchema>;

export const latestResumeAnalysisSchema = z.object({
  analysis: resumeAnalysisSchema.nullable(),
});

export type LatestResumeAnalysisView = z.output<typeof latestResumeAnalysisSchema>;

export const githubSchema = z
  .string()
  .regex(/^(https?:\/\/)?(www\.)?(github\.com\/)?[A-Za-z0-9-]{1,39}\/?$/)
  .nullable();

export const interviewAnswersBodySchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string(),
      durationSeconds: z.number().int().min(0).max(productRules.interviewMaxAnswerSeconds),
      autoSent: z.boolean(),
      repeats: z.number().int().min(0),
    }),
  ),
});

export type InterviewAnswersBody = z.output<typeof interviewAnswersBodySchema>;

export const interviewSessionSchema = z.object({
  id: z.string(),
  questions: z.array(z.object({ id: z.string(), prompt: z.string() })),
  maxAnswerSeconds: z.number(),
  maxMinutes: z.number(),
});

export type InterviewSessionView = z.output<typeof interviewSessionSchema>;

export const interviewResultSchema = z.object({
  id: z.string(),
  score: z.number(),
  suggestions: z.array(suggestionSchema),
  createdAt: z.string(),
});

export type InterviewResultView = z.output<typeof interviewResultSchema>;
