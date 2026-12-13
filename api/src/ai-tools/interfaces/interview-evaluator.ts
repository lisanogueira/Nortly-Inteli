import type { Suggestion } from './suggestion';

export interface InterviewAnswer {
  questionId: string;
  durationSeconds: number;
  autoSent: boolean;
  repeats: number;
}

export interface InterviewEvaluator {
  evaluate(input: {
    questionIds: string[];
    answers: InterviewAnswer[];
  }): Promise<{ score: number; suggestions: Suggestion[] }>;
}

export const INTERVIEW_EVALUATOR = Symbol('INTERVIEW_EVALUATOR');
