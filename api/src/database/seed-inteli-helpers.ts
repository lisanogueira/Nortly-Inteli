import type { SeedQuestion, SeedTask } from './seed-content-types';
import { provaReadings } from './seed-inteli-prova-readings';

export interface QuestionInput {
  prompt: string;
  labels: string[];
  correct: number;
  explanation: string;
}

export interface TaskInput {
  id: string;
  title: string;
  topic: string;
  xp: number;
  reading: string[];
  mentored?: boolean;
  questions: [QuestionInput, QuestionInput, QuestionInput];
}

export function q(
  prompt: string,
  labels: string[],
  correct: number,
  explanation: string,
): QuestionInput {
  return { prompt, labels, correct, explanation };
}

function toQuestion(taskId: string, index: number, input: QuestionInput): SeedQuestion {
  return {
    id: `${taskId}-q${index + 1}`,
    prompt: input.prompt,
    labels: input.labels,
    correctIndex: input.correct,
    explanation: input.explanation,
  };
}

function readingMinutesOf(reading: readonly string[]): number {
  const words = reading.join(' ').split(/\s+/).length;
  return Math.max(2, Math.ceil(words / 160) + 1);
}

export function task(input: TaskInput): SeedTask {
  return {
    id: input.id,
    title: input.title,
    topic: input.topic,
    headline: input.title,
    xp: input.xp,
    minutes: Math.round(input.xp / 4),
    readingMinutes: readingMinutesOf(provaReadings[input.id] ?? input.reading),
    reading: provaReadings[input.id] ?? input.reading,
    mentored: input.mentored ?? false,
    questions: input.questions.map((question, index) => toQuestion(input.id, index, question)),
  };
}
