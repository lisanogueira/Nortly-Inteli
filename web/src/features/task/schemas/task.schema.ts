import { z } from 'zod';
import type { AnswerCheck, QuizResult, TaskDetail } from '../interfaces/task.interface';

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
}) satisfies z.ZodType<TaskDetail>;

export const answerCheckSchema = z.object({
  correct: z.boolean(),
  correctOptionId: z.string(),
  explanation: z.string(),
}) satisfies z.ZodType<AnswerCheck>;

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
}) satisfies z.ZodType<QuizResult>;
