import { z } from 'zod';
import { userSchema } from '@/features/auth';
import {
  goalIds,
  levelIds,
  startingPointIds,
  type CareerSuggestion,
  type CompleteOnboardingInput,
  type CompleteOnboardingResult,
  type RegisterInput,
  type RegisterResult,
  type DiscoveryQuestion,
  type OnboardingCareer,
} from '../interfaces/onboarding.interface';
import { phoneSchema } from './onboarding-forms.schema';
import type { OnboardingDraft } from '../interfaces/onboarding-step.interface';

const taskPreviewSchema = z.object({
  id: z.string(),
  title: z.string(),
  minutes: z.number(),
  xp: z.number(),
});

export const onboardingCareerSchema = z.object({
  id: z.string(),
  name: z.string(),
  published: z.boolean(),
  summary: z.string(),
  dayToDay: z.array(z.string()),
  totalStages: z.number(),
  stages: z.array(
    z.object({ index: z.number(), title: z.string(), tasks: z.array(taskPreviewSchema) }),
  ),
  firstTask: taskPreviewSchema.nullable(),
}) satisfies z.ZodType<OnboardingCareer>;

export const careersResponseSchema = z.object({ careers: z.array(onboardingCareerSchema) });

export const discoveryQuestionSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  options: z.array(z.object({ id: z.string(), label: z.string() })),
}) satisfies z.ZodType<DiscoveryQuestion>;

export const discoveryQuestionsResponseSchema = z.object({
  questions: z.array(discoveryQuestionSchema),
});

const discoveryAnswerSchema = z.object({ questionId: z.string(), optionId: z.string() });

export const discoveryRequestSchema = z.object({ answers: z.array(discoveryAnswerSchema) });

export const careerSuggestionSchema = z.object({
  careerId: z.string(),
  reasons: z.array(z.string()),
}) satisfies z.ZodType<CareerSuggestion>;

export const discoveryResponseSchema = z.object({ suggestions: z.array(careerSuggestionSchema) });

const answersShape = {
  nickname: z.string().trim().min(2).max(24),
  phone: phoneSchema,
  level: z.enum(levelIds),
  startingPoint: z.enum(startingPointIds),
  knowsGoal: z.boolean(),
  careerId: z.string(),
  reminderTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .nullable(),
  discoveryAnswers: z.array(discoveryAnswerSchema),
};

export const completeOnboardingInputSchema = z.object(
  answersShape,
) satisfies z.ZodType<CompleteOnboardingInput>;

export const registerInputSchema = z.object({
  ...answersShape,
  method: z.enum(['email', 'google', 'github']),
  email: z.string().optional(),
  password: z.string().optional(),
}) satisfies z.ZodType<RegisterInput>;

export const registerResultSchema = z.object({
  careerId: z.string(),
  firstTaskId: z.string().nullable(),
  user: userSchema,
}) satisfies z.ZodType<RegisterResult>;

export const completeOnboardingResultSchema = z.object({
  careerId: z.string(),
  firstTaskId: z.string().nullable(),
}) satisfies z.ZodType<CompleteOnboardingResult>;

const stepSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('nickname') }),
  z.object({ kind: z.literal('level') }),
  z.object({ kind: z.literal('start') }),
  z.object({ kind: z.literal('goal') }),
  z.object({ kind: z.literal('careers') }),
  z.object({ kind: z.literal('career'), careerId: z.string() }),
  z.object({ kind: z.literal('discovery'), index: z.number().int().min(0) }),
  z.object({ kind: z.literal('suggestions') }),
  z.object({ kind: z.literal('summary') }),
  z.object({ kind: z.literal('reminder') }),
  z.object({ kind: z.literal('account') }),
  z.object({ kind: z.literal('plan') }),
]);

export const onboardingDraftSchema = z
  .object({
    history: z.array(stepSchema).min(1),
    nickname: z.string(),
    phone: z.string().default(''),
    level: z.enum(levelIds).nullable(),
    startingPoint: z.enum(startingPointIds).nullable(),
    goal: z.enum(goalIds).nullable(),
    discoveryAnswers: z.record(z.string(), z.string()),
    suggestions: z.array(careerSuggestionSchema).nullable(),
    careerId: z.string().nullable(),
    reminderTime: z.string().nullable(),
  })
  .transform(({ history, ...draft }) => ({
    ...draft,
    history: history.filter(
      (step): step is Exclude<typeof step, { kind: 'summary' }> => step.kind !== 'summary',
    ),
  })) satisfies z.ZodType<OnboardingDraft>;
