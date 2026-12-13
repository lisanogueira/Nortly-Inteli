import type { Tx } from '../../database/tx';
import type { SanctionRecord } from './account-sanction.repository';

export type DirectoryStatus = 'open' | 'suspended' | 'banned' | 'closed';

export interface DirectoryRow {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  closedAt: Date | null;
  adminVersion: number;
  onboardingCompleted: boolean;
  sanctions: SanctionRecord[];
}

export interface DirectoryDetailRow extends DirectoryRow {
  career: { id: string; name: string } | null;
}

export interface DirectoryCursor {
  at: Date;
  id: string;
}

export interface DirectoryQuery {
  prefix: string | null;
  status: DirectoryStatus | null;
  at: Date;
  after: DirectoryCursor | null;
  limit: number;
}

export interface UserDirectoryRepository {
  search(tx: Tx, query: DirectoryQuery): Promise<DirectoryRow[]>;
  find(tx: Tx, id: string): Promise<DirectoryDetailRow | null>;
  countCreatedBetween(tx: Tx, from: Date, to: Date): Promise<number>;
}

export const USER_DIRECTORY_REPOSITORY = Symbol('USER_DIRECTORY_REPOSITORY');
