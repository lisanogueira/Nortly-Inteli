import { assembleBlock } from './assemble';
import type { AttemptState, BlockAnswer, BlockState } from './attempt-state';
import { blockCount, nextDifficulty, wentUp } from './exam-rules';
import { blockResult } from './scoring';

export function firstBlock(seed: number): AttemptState {
  return { seed, blocks: [assembleBlock(1, 1, new Set(), seed)] };
}

export interface BlockSubmission {
  answers: BlockAnswer[];
  discardedId: string | null;
}

export function submitBlock(state: AttemptState, submission: BlockSubmission): AttemptState {
  const blocks = state.blocks.map((block) =>
    block.answers === null
      ? {
          ...block,
          answers: block.questionIds.map((questionId) => ({
            questionId,
            choice:
              submission.answers.find((answer) => answer.questionId === questionId)?.choice ?? null,
          })),
          discardedId:
            submission.discardedId !== null && block.questionIds.includes(submission.discardedId)
              ? submission.discardedId
              : null,
        }
      : block,
  );
  const last = blocks.at(-1);
  if (!last || last.number >= blockCount) return { ...state, blocks };
  const result = blockResult(last);
  const difficulty = nextDifficulty(
    last.number + 1,
    last.difficulty,
    wentUp(result.correct, result.total),
  );
  const used = new Set(blocks.flatMap((block) => block.questionIds));
  return {
    ...state,
    blocks: [...blocks, assembleBlock(last.number + 1, difficulty, used, state.seed)],
  };
}

export function closeOpenBlocks(state: AttemptState): AttemptState {
  return {
    ...state,
    blocks: state.blocks.map((block): BlockState =>
      block.answers === null
        ? {
            ...block,
            answers: block.questionIds.map((questionId) => ({ questionId, choice: null })),
          }
        : block,
    ),
  };
}

export function isComplete(state: AttemptState): boolean {
  return (
    state.blocks.length === blockCount && state.blocks.every((block) => block.answers !== null)
  );
}
