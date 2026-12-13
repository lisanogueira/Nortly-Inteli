import type { Tx } from '../../database/tx';
import type { AttemptFacts } from './attempt-record';

export interface AttemptSummaryRecord {
  id: string;
  startedAt: Date;
  finishedAt: Date | null;
  score: number | null;
}

export interface SimuladoRepository {
  create(tx: Tx, attempt: AttemptFacts): Promise<void>;
  findOwned(tx: Tx, userId: string, id: string): Promise<AttemptFacts | null>;
  findRunning(tx: Tx, userId: string): Promise<AttemptFacts | null>;
  save(tx: Tx, attempt: AttemptFacts, score: number | null): Promise<void>;
  listByUser(tx: Tx, userId: string): Promise<AttemptSummaryRecord[]>;
}

export const SIMULADO_REPOSITORY = Symbol('SIMULADO_REPOSITORY');
