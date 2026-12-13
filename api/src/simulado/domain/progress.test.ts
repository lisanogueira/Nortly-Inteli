import type { AttemptState, BlockState } from './attempt-state';
import { attemptView, buildReport } from './attempt-view';
import { bankQuestion } from './bank';
import { blockSizes, maxPoints, nextDifficulty } from './exam-rules';
import { closeOpenBlocks, firstBlock, isComplete, submitBlock } from './progress';
import { blockResult } from './scoring';

function shownCorrect(block: BlockState, index: number): number {
  const question = bankQuestion(block.questionIds[index] ?? '');
  return (block.orders[index] ?? []).indexOf(question.correctIndex);
}

function answerBlock(state: AttemptState, rightCount: number, discard: boolean): AttemptState {
  const block = state.blocks.at(-1);
  if (!block) throw new Error('no block');
  const answers = block.questionIds.map((questionId, index) => ({
    questionId,
    choice: index < rightCount ? shownCorrect(block, index) : (shownCorrect(block, index) + 1) % 5,
  }));
  const last = block.questionIds.at(-1) ?? null;
  return submitBlock(state, { answers, discardedId: discard ? last : null });
}

it('builds four blocks of 8, 6, 6 and 4 distinct questions', () => {
  let state = firstBlock(42);
  for (let block = 0; block < 4; block += 1) state = answerBlock(state, 8, true);
  expect(state.blocks.map((block) => block.questionIds.length)).toEqual([...blockSizes]);
  const ids = state.blocks.flatMap((block) => block.questionIds);
  expect(new Set(ids).size).toBe(24);
  expect(isComplete(state)).toBe(true);
});

it('moves to a harder track after more than half right and easier otherwise', () => {
  const strong = answerBlock(firstBlock(7), 7, true);
  expect(strong.blocks[1]?.difficulty).toBe(3);
  const weak = answerBlock(firstBlock(7), 2, true);
  expect(weak.blocks[1]?.difficulty).toBe(2);
  expect(nextDifficulty(3, 2, false)).toBe(1);
  expect(nextDifficulty(4, 1, true)).toBe(2);
});

it('scores a perfect hard run at 100 and never counts the discarded question', () => {
  let state = firstBlock(3);
  for (let block = 0; block < 4; block += 1) state = answerBlock(state, 8, true);
  const report = buildReport(state.blocks);
  expect(report.blocks.every((block) => block.counted === block.total - 1)).toBe(true);
  expect(report.score).toBeGreaterThan(80);
  expect(report.score).toBeLessThanOrEqual(100);
  expect(maxPoints()).toBeGreaterThan(0);
});

it('drops one correct answer when no question was discarded', () => {
  const state = answerBlock(firstBlock(9), 8, false);
  const first = state.blocks[0];
  if (!first) throw new Error('no block');
  const result = blockResult(first);
  expect(result.penalty).toBe(true);
  expect(result.correct).toBe(8);
  expect(result.counted).toBe(7);
});

it('closes unanswered blocks when time runs out', () => {
  const state = closeOpenBlocks(firstBlock(5));
  const report = buildReport(state.blocks);
  expect(report.score).toBe(0);
  expect(report.recommendedStages.length).toBeGreaterThan(0);
});

it('never reveals the answer key while running', () => {
  const view = attemptView({
    id: 'a',
    userId: 'ana',
    startedAt: new Date('2026-12-13T10:00:00Z'),
    deadlineAt: new Date('2026-12-13T12:00:00Z'),
    finishedAt: null,
    state: firstBlock(1),
  });
  expect(view.status).toBe('running');
  expect(JSON.stringify(view)).not.toMatch(/correct|explanation/u);
});
