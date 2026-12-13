import type { Tx } from '../../database/tx';

export interface WaitlistEntryRecord {
  id: string;
  careerId: string;
  userId: string;
  createdAt: Date;
}

export interface WaitlistRepository {
  add(tx: Tx, entry: WaitlistEntryRecord): Promise<void>;
}

export const WAITLIST_REPOSITORY = Symbol('WAITLIST_REPOSITORY');
