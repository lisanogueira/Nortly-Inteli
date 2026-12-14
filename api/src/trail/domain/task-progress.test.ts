import { summarizeAttempts, type AttemptFact } from './task-progress';

function attempt(correctCount: number, minute: number, lineageId = 't1'): AttemptFact {
  return {
    lineageId,
    correctCount,
    total: 3,
    passed: correctCount >= 2,
    attemptedAt: new Date(Date.UTC(2026, 9, 21, 12, minute)),
  };
}

it('keeps a task passed after a failed attempt followed by a pass', () => {
  const progress = summarizeAttempts([attempt(1, 0), attempt(2, 1)]).get('t1');
  expect(progress).toEqual({ passed: true, perfect: false, failedLastAttempt: false });
});

it('marks a perfect pass', () => {
  expect(summarizeAttempts([attempt(3, 0)]).get('t1')).toMatchObject({
    passed: true,
    perfect: true,
  });
  expect(summarizeAttempts([attempt(2, 0)]).get('t1')).toMatchObject({
    passed: true,
    perfect: false,
  });
});

it('flags a task whose latest attempt failed and was never passed', () => {
  expect(summarizeAttempts([attempt(1, 0)]).get('t1')).toEqual({
    passed: false,
    perfect: false,
    failedLastAttempt: true,
  });
});

it('does not flag a failed redo of a task that was already passed', () => {
  expect(summarizeAttempts([attempt(3, 0), attempt(0, 1)]).get('t1')).toMatchObject({
    passed: true,
    failedLastAttempt: false,
  });
});

it('orders attempts by time before judging the latest one', () => {
  expect(summarizeAttempts([attempt(1, 5), attempt(3, 1)]).get('t1')).toMatchObject({
    passed: true,
  });
});

it('summarizes each task apart and leaves untouched tasks out', () => {
  const progress = summarizeAttempts([attempt(3, 0, 'a'), attempt(0, 1, 'b')]);
  expect([...progress.keys()].sort()).toEqual(['a', 'b']);
});

it('merges attempts of tasks with the same lineage', () => {
  const progress = summarizeAttempts([attempt(1, 0, 'L1'), attempt(3, 1, 'L1')]).get('L1');
  expect(progress).toEqual({ passed: true, perfect: true, failedLastAttempt: false });
});

it('does not count an old pass that falls short of two thirds of the quiz', () => {
  const weak = { ...attempt(2, 1), total: 5, passed: true };
  expect(summarizeAttempts([weak]).get('t1')).toMatchObject({ passed: false });
});
