import type { Tx } from '../../database/tx';

export type SanctionKind = 'suspension' | 'ban';

export interface SanctionRecord {
  id: string;
  userId: string;
  kind: SanctionKind;
  reason: string;
  caseId: string | null;
  startsAt: Date;
  endsAt: Date | null;
  createdBy: string;
  liftedAt: Date | null;
  liftedBy: string | null;
}

export interface AccountFacts {
  closedAt: Date | null;
  adminVersion: number;
  passwordChangedAt: Date | null;
}

export interface AccountSanctionRepository {
  findFacts(tx: Tx, userId: string): Promise<AccountFacts | null>;
  insert(tx: Tx, record: SanctionRecord): Promise<void>;
  find(tx: Tx, id: string): Promise<SanctionRecord | null>;
  listForUser(tx: Tx, userId: string): Promise<SanctionRecord[]>;
  lift(tx: Tx, ids: readonly string[], at: Date, liftedBy: string): Promise<number>;
  bumpVersion(tx: Tx, userId: string, expected: number | null): Promise<number | null>;
}

export const ACCOUNT_SANCTION_REPOSITORY = Symbol('ACCOUNT_SANCTION_REPOSITORY');
