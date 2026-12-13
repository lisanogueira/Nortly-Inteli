import type { Tx } from '../../database/tx';

export interface BlockRepository {
  insertIfAbsent(tx: Tx, blockerId: string, blockedId: string, at: Date): Promise<void>;
  blockedBy(tx: Tx, blockerId: string): Promise<string[]>;
  remove(tx: Tx, blockerId: string, blockedId: string): Promise<boolean>;
  deleteInvolving(tx: Tx, userId: string): Promise<void>;
}

export const BLOCK_REPOSITORY = Symbol('BLOCK_REPOSITORY');
