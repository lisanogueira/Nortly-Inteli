import type { BlockState } from './attempt-state';
import { questionBank } from './bank';
import type { Difficulty } from './bank-types';
import { blockSize } from './exam-rules';
import { seededRandom, shuffled } from './random';

const firstBlockMix: Difficulty[] = [1, 1, 1, 1, 1, 2, 2, 2];

function targets(block: number, difficulty: Difficulty): Difficulty[] {
  if (block === 1) return firstBlockMix;
  return Array.from({ length: blockSize(block) }, () => difficulty);
}

function distance(from: Difficulty, to: Difficulty): number {
  return Math.abs(from - to);
}

export function assembleBlock(
  block: number,
  difficulty: Difficulty,
  usedIds: Set<string>,
  seed: number,
): BlockState {
  const next = seededRandom(seed * 31 + block);
  const pool = shuffled(
    questionBank.filter((question) => !usedIds.has(question.id)),
    next,
  );
  const areaUse = new Map<string, number>();
  const picked: string[] = [];
  for (const target of targets(block, difficulty)) {
    const candidates = pool
      .filter((question) => !picked.includes(question.id))
      .sort(
        (left, right) =>
          distance(left.difficulty, target) - distance(right.difficulty, target) ||
          (areaUse.get(left.area) ?? 0) - (areaUse.get(right.area) ?? 0),
      );
    const chosen = candidates[0];
    if (!chosen) break;
    picked.push(chosen.id);
    areaUse.set(chosen.area, (areaUse.get(chosen.area) ?? 0) + 1);
  }
  return {
    number: block,
    difficulty: block === 1 ? 1 : difficulty,
    questionIds: picked,
    orders: picked.map(() => shuffled([0, 1, 2, 3, 4], next)),
    answers: null,
    discardedId: null,
  };
}
