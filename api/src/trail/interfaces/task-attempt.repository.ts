import type { Tx } from '../../database/tx';

export interface TaskAttemptRecord {
  id: string;
  userId: string;
  taskId: string;
  correctCount: number;
  total: number;
  passed: boolean;
  attemptedAt: Date;
}

export interface TaskAttemptFact extends TaskAttemptRecord {
  lineageId: string;
}

export interface TaskAttemptRepository {
  create(tx: Tx, attempt: TaskAttemptRecord): Promise<void>;
  listByUser(tx: Tx, userId: string): Promise<TaskAttemptFact[]>;
}

export const TASK_ATTEMPT_REPOSITORY = Symbol('TASK_ATTEMPT_REPOSITORY');
