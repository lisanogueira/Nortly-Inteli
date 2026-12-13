import type { InterviewAnswer } from '../interfaces/interview-evaluator';
import { DurationInterviewEvaluator } from './duration-interview-evaluator';

const questionIds = ['q1', 'q2', 'q3', 'q4', 'q5'];

function answersOf(seconds: number, count = 5): InterviewAnswer[] {
  return questionIds.slice(0, count).map((questionId) => ({
    questionId,
    durationSeconds: seconds,
    autoSent: false,
    repeats: 0,
  }));
}

const evaluator = new DurationInterviewEvaluator();

it('scores balanced answers without the complete suggestion', async () => {
  const result = await evaluator.evaluate({ questionIds, answers: answersOf(30) });
  expect(result.score).toBe(88);
  expect(result.suggestions.map((suggestion) => suggestion.id)).toEqual(['i-direct', 'i-example']);
});

it('scores very short answers as barely answered', async () => {
  const result = await evaluator.evaluate({ questionIds, answers: answersOf(1) });
  expect(result.score).toBe(48);
  expect(result.suggestions.map((suggestion) => suggestion.id)).toEqual([
    'i-direct',
    'i-example',
    'i-complete',
  ]);
});

it('caps the score at 96', async () => {
  const many = Array.from({ length: 12 }, (_, index) => ({
    questionId: `q${index}`,
    durationSeconds: 40,
    autoSent: false,
    repeats: 0,
  }));
  const result = await evaluator.evaluate({
    questionIds: many.map((answer) => answer.questionId),
    answers: many,
  });
  expect(result.score).toBe(96);
});

it('asks to complete when a question has no answered reply', async () => {
  const result = await evaluator.evaluate({ questionIds, answers: answersOf(30, 3) });
  expect(result.score).toBe(48 + 12 + 12);
  expect(result.suggestions.map((suggestion) => suggestion.id)).toContain('i-complete');
});

it('names the longest answer in the direct suggestion', async () => {
  const answers = answersOf(30).map((answer, index) =>
    index === 2 ? { ...answer, durationSeconds: 85 } : answer,
  );
  const result = await evaluator.evaluate({ questionIds, answers });
  expect(result.suggestions[0]?.body).toContain('Na pergunta 3');
});
