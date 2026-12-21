import { z } from 'zod';
import { userSchema } from '@/features/auth';
import {
  familiarityIds,
  startingPointIds,
  type CompleteOnboardingInput,
  type CompleteOnboardingResult,
  type RegisterInput,
  type RegisterResult,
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

const discoveryAnswerSchema = z.object({ questionId: z.string(), optionId: z.string() });

const answersShape = {
  nickname: z.string().trim().min(2).max(24),
  phone: phoneSchema,
  level: z.enum(familiarityIds),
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
  z.object({ kind: z.literal('familiarity') }),
  z.object({ kind: z.literal('start') }),
  z.object({ kind: z.literal('reminder') }),
  z.object({ kind: z.literal('account') }),
]);

export const onboardingDraftSchema = z.object({
  history: z.array(stepSchema).min(1),
  nickname: z.string(),
  phone: z.string().default(''),
  familiarity: z.enum(familiarityIds).nullable(),
  startingPoint: z.enum(startingPointIds).nullable(),
  reminderTime: z.string().nullable(),
}) satisfies z.ZodType<OnboardingDraft>;
