import { z } from 'zod';
import { normalizePhone } from '../../common/phone';

const maxDiscoveryAnswers = 20;
const maxNicknameLength = 24;
const maxEmailLength = 254;
const maxPasswordLength = 1024;

const levelIds = [
  'knows-inteli',
  'new-to-inteli',
  'never-studied',
  'tried-alone',
  'courses',
  'works-in-tech',
] as const;
const startingPointIds = ['studying', 'other-area', 'restarting', 'first-contact'] as const;

const phoneSchema = z.string().transform((value, context) => {
  if (value.trim() === '') return null;
  const phone = normalizePhone(value);
  if (phone === null) {
    context.addIssue({ code: 'custom', message: 'Invalid phone number' });
    return z.NEVER;
  }
  return phone;
});

const discoveryAnswerSchema = z.object({ questionId: z.string(), optionId: z.string() });

export const discoveryRequestSchema = z.object({
  answers: z.array(discoveryAnswerSchema).max(maxDiscoveryAnswers),
});

export type DiscoveryRequest = z.output<typeof discoveryRequestSchema>;

const answersShape = {
  nickname: z.string().trim().min(2).max(maxNicknameLength),
  phone: phoneSchema,
  level: z.enum(levelIds),
  startingPoint: z.enum(startingPointIds),
  knowsGoal: z.boolean(),
  careerId: z.string(),
  reminderTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .nullable(),
  discoveryAnswers: z.array(discoveryAnswerSchema).max(maxDiscoveryAnswers),
};

export const completeOnboardingBodySchema = z.object(answersShape);

export type CompleteOnboardingBody = z.output<typeof completeOnboardingBodySchema>;

export const registerBodySchema = z.object({
  ...answersShape,
  method: z.literal('email'),
  email: z.string().max(maxEmailLength).optional(),
  password: z.string().max(maxPasswordLength).optional(),
});

export type RegisterBody = z.output<typeof registerBodySchema>;

const taskPreviewSchema = z.object({
  id: z.string(),
  title: z.string(),
  minutes: z.number(),
  xp: z.number(),
});

export type TaskPreview = z.output<typeof taskPreviewSchema>;

const onboardingCareerSchema = z.object({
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
});

export type OnboardingCareer = z.output<typeof onboardingCareerSchema>;

export const careersResponseSchema = z.object({ careers: z.array(onboardingCareerSchema) });

export type CareersResponse = z.output<typeof careersResponseSchema>;

const discoveryQuestionSchema = z.object({
  id: z.string(),
  prompt: z.string(),
  options: z.array(z.object({ id: z.string(), label: z.string() })),
});

export const discoveryQuestionsResponseSchema = z.object({
  questions: z.array(discoveryQuestionSchema),
});

export type DiscoveryQuestionsResponse = z.output<typeof discoveryQuestionsResponseSchema>;

export const discoveryResponseSchema = z.object({
  suggestions: z.array(z.object({ careerId: z.string(), reasons: z.array(z.string()) })),
});

export type DiscoveryResponse = z.output<typeof discoveryResponseSchema>;

export const completeOnboardingResultSchema = z.object({
  careerId: z.string(),
  firstTaskId: z.string().nullable(),
});

export type CompleteOnboardingResult = z.output<typeof completeOnboardingResultSchema>;

export const registerResultSchema = completeOnboardingResultSchema.extend({
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    provider: z.enum(['email', 'google', 'github']),
    onboardingCompleted: z.boolean(),
    plan: z.enum(['free', 'paid']),
  }),
});

export type RegisterResult = z.output<typeof registerResultSchema>;

export const okSchema = z.object({ ok: z.boolean() });

export type Ok = z.output<typeof okSchema>;
