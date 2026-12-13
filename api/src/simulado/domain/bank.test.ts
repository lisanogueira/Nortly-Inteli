import { questionBank } from './bank';
import { areas } from './bank-types';

it('has unique, well-formed questions', () => {
  const ids = new Set(questionBank.map((question) => question.id));
  expect(ids.size).toBe(questionBank.length);
  for (const question of questionBank) {
    expect(question.options).toHaveLength(5);
    expect(new Set(question.options).size).toBe(5);
    expect(question.correctIndex).toBeGreaterThanOrEqual(0);
    expect(question.correctIndex).toBeLessThan(5);
    expect(question.explanation.length).toBeGreaterThan(10);
  }
});

it('covers every area of the official syllabus at every difficulty', () => {
  for (const area of areas) {
    const levels = new Set(
      questionBank.filter((question) => question.area === area).map((q) => q.difficulty),
    );
    expect([...levels].sort()).toEqual([1, 2, 3]);
  }
});

it('has enough questions for the hardest track', () => {
  const hard = questionBank.filter((question) => question.difficulty === 3).length;
  expect(hard).toBeGreaterThanOrEqual(16);
});
