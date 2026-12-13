import { z } from 'zod';
import type {
  AiSuggestion,
  AiUsage,
  InterviewResult,
  InterviewSession,
  LatestResumeAnalysis,
  ResumeAnalysis,
  ResumeSuggestion,
} from '../interfaces/ai-tools.interface';

const toolUsageSchema = z.object({ used: z.number(), remaining: z.number() });

export const aiUsageSchema = z.object({
  tier: z.enum(['free', 'paid']),
  limit: z.number(),
  resume: toolUsageSchema,
  interview: toolUsageSchema,
}) satisfies z.ZodType<AiUsage>;

const suggestionSchema = z.object({
  id: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  title: z.string(),
  body: z.string(),
}) satisfies z.ZodType<AiSuggestion>;

const resumeSuggestionSchema = z.object({
  id: z.string(),
  priority: z.enum(['high', 'medium', 'low']),
  title: z.string(),
  body: z.string(),
  quote: z.string().nullable(),
  rewrite: z.string().nullable(),
}) satisfies z.ZodType<ResumeSuggestion>;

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
}) satisfies z.ZodType<ResumeAnalysis>;

export const latestResumeAnalysisSchema = z.object({
  analysis: resumeAnalysisSchema.nullable(),
}) satisfies z.ZodType<LatestResumeAnalysis>;

export const interviewSessionSchema = z.object({
  id: z.string(),
  questions: z.array(z.object({ id: z.string(), prompt: z.string() })),
  maxAnswerSeconds: z.number(),
  maxMinutes: z.number(),
}) satisfies z.ZodType<InterviewSession>;

export const interviewResultSchema = z.object({
  id: z.string(),
  score: z.number(),
  suggestions: z.array(suggestionSchema),
  createdAt: z.string(),
}) satisfies z.ZodType<InterviewResult>;
