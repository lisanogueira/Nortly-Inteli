import type { JsonValue } from '../../common/json';
import type { Tx } from '../../database/tx';

export interface IdempotencyRecord {
  memberId: string;
  key: string;
  scope: string;
  payloadHash: string;
  response: JsonValue;
  createdAt: Date;
}

export interface IdempotencyRepository {
  lock(tx: Tx, memberId: string, key: string): Promise<void>;
  find(tx: Tx, memberId: string, key: string): Promise<IdempotencyRecord | null>;
  insert(tx: Tx, record: IdempotencyRecord): Promise<void>;
  deleteCreatedBefore(tx: Tx, cutoff: Date): Promise<number>;
}

export const IDEMPOTENCY_REPOSITORY = Symbol('IDEMPOTENCY_REPOSITORY');
