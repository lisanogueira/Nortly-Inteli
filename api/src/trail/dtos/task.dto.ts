import { z } from 'zod';

const maxAnswers = 20;

export const quizAnswerSchema = z.object({ questionId: z.string(), optionId: z.string() });

export type QuizAnswer = z.output<typeof quizAnswerSchema>;

export const completeBodySchema = z.object({ answers: z.array(quizAnswerSchema).max(maxAnswers) });

export type CompleteBody = z.output<typeof completeBodySchema>;

export const taskDetailSchema = z.object({
  id: z.string(),
  title: z.string(),
  topic: z.string(),
  careerName: z.string(),
  position: z.number(),
  xp: z.number(),
  minutes: z.number(),
  readingMinutes: z.number(),
  reading: z.array(z.string()),
  mentorName: z.string().nullable(),
  status: z.enum(['done', 'current', 'locked']),
  passingScore: z.number(),
  questions: z.array(
    z.object({
      id: z.string(),
      prompt: z.string(),
      options: z.array(z.object({ id: z.string(), label: z.string() })),
    }),
  ),
});

export type TaskDetail = z.output<typeof taskDetailSchema>;

export const answerCheckSchema = z.object({
  correct: z.boolean(),
  correctOptionId: z.string(),
  explanation: z.string(),
});

export type AnswerCheck = z.output<typeof answerCheckSchema>;

export const quizResultSchema = z.object({
  passed: z.boolean(),
  correctCount: z.number(),
  total: z.number(),
  passingScore: z.number(),
  xpEarned: z.number(),
  bonusXp: z.number(),
  streakCounted: z.boolean(),
  streakDays: z.number(),
  newLevel: z.number().nullable(),
  nextTaskId: z.string().nullable(),
  trailCompleted: z.boolean(),
  alreadyCompleted: z.boolean(),
});

export type QuizResult = z.output<typeof quizResultSchema>;
