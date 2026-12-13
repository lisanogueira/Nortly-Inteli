import type { Tx } from '../../database/tx';
import type { Suggestion } from './suggestion';

export interface InterviewSessionRecord {
  id: string;
  userId: string;
  questionIds: string[];
  startedAt: Date;
  completedAt: Date | null;
  score: number | null;
  suggestions: Suggestion[] | null;
}

export interface InterviewRepository {
  questionsFor(tx: Tx, careerId: string, limit: number): Promise<{ id: string; prompt: string }[]>;
  deletePending(tx: Tx, userId: string): Promise<void>;
  create(
    tx: Tx,
    session: Pick<InterviewSessionRecord, 'id' | 'userId' | 'questionIds' | 'startedAt'>,
  ): Promise<void>;
  findPending(tx: Tx, userId: string, id: string): Promise<InterviewSessionRecord | null>;
  complete(
    tx: Tx,
    userId: string,
    id: string,
    result: { score: number; suggestions: Suggestion[]; at: Date },
  ): Promise<boolean>;
  deletePendingById(tx: Tx, userId: string, id: string): Promise<void>;
  countCompleted(tx: Tx, userId: string): Promise<number>;
  deleteAll(tx: Tx, userId: string): Promise<void>;
}

export const INTERVIEW_REPOSITORY = Symbol('INTERVIEW_REPOSITORY');
