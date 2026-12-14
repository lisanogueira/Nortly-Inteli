import { answersFor, testQuiz } from '../../../test/catalog-data';
import { gradeQuiz, isPassing, passingScoreFor } from './quiz';

const questions = testQuiz('be-t1');

it('counts the correct answers', () => {
  expect(gradeQuiz(questions, answersFor('be-t1', 2))).toEqual({ correctCount: 2, total: 3 });
  expect(gradeQuiz(questions, answersFor('be-t1', 3))).toEqual({ correctCount: 3, total: 3 });
  expect(gradeQuiz(questions, answersFor('be-t1', 0))).toEqual({ correctCount: 0, total: 3 });
});

it('refuses a different number of answers', () => {
  expect(gradeQuiz(questions, answersFor('be-t1', 3).slice(0, 2))).toBeNull();
  expect(gradeQuiz(questions, [...answersFor('be-t1', 3), ...answersFor('be-t1', 1)])).toBeNull();
});

it('refuses a repeated question', () => {
  const [first, , third] = answersFor('be-t1', 3);
  if (!first || !third) throw new Error('fixture');
  expect(gradeQuiz(questions, [first, first, third])).toBeNull();
});

it('refuses a question from another task', () => {
  const [, second, third] = answersFor('be-t1', 3);
  if (!second || !third) throw new Error('fixture');
  const foreign = { questionId: 'be-t2-q1', optionId: 'be-t2-q1-o2' };
  expect(gradeQuiz(questions, [foreign, second, third])).toBeNull();
});

it('refuses an option that belongs to another question', () => {
  const [, second, third] = answersFor('be-t1', 3);
  if (!second || !third) throw new Error('fixture');
  const crossed = { questionId: 'be-t1-q1', optionId: 'be-t1-q2-o1' };
  expect(gradeQuiz(questions, [crossed, second, third])).toBeNull();
});

it('asks for two thirds of the questions to pass', () => {
  expect([3, 4, 5, 6].map(passingScoreFor)).toEqual([2, 3, 4, 4]);
  expect(isPassing({ correctCount: 2, total: 5 })).toBe(false);
  expect(isPassing({ correctCount: 4, total: 5 })).toBe(true);
});
