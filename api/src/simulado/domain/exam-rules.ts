import type { Difficulty } from './bank-types';

export const blockSizes = [8, 6, 6, 4] as const;
export const blockCount = blockSizes.length;
export const blockWeights = [1.2, 1.2, 0.8, 0.8] as const;
export const difficultyValue: Record<Difficulty, number> = { 1: 0.8, 2: 1, 3: 1.25 };
export const examDurationMs = 120 * 60_000;

export function blockSize(block: number): number {
  return blockSizes[block - 1] ?? 0;
}

export function blockWeight(block: number): number {
  return blockWeights[block - 1] ?? 0;
}

export function wentUp(correct: number, size: number): boolean {
  return correct > size / 2;
}

export function nextDifficulty(block: number, previous: Difficulty, up: boolean): Difficulty {
  if (block === 2) return up ? 3 : 2;
  if (up) return previous === 1 ? 2 : 3;
  return previous === 3 ? 2 : 1;
}

export function maxPoints(): number {
  return blockSizes.reduce(
    (sum, size, index) => sum + (size - 1) * difficultyValue[3] * (blockWeights[index] ?? 0),
    0,
  );
}
