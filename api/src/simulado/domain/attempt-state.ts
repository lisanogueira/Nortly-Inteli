import type { Difficulty } from './bank-types';

export interface BlockAnswer {
  questionId: string;
  choice: number | null;
}

export interface BlockState {
  number: number;
  difficulty: Difficulty;
  questionIds: string[];
  orders: number[][];
  answers: BlockAnswer[] | null;
  discardedId: string | null;
}

export interface AttemptState {
  seed: number;
  blocks: BlockState[];
}

export interface AttemptFacts {
  id: string;
  userId: string;
  startedAt: Date;
  deadlineAt: Date;
  finishedAt: Date | null;
  state: AttemptState;
}
