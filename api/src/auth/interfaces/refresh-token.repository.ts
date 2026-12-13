import type { Tx } from '../../database/tx';

export interface RefreshTokenRecord {
  id: string;
  userId: string;
  familyId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  replacedBy: string | null;
  rotatedAt: Date | null;
}

export interface NewRefreshToken {
  id: string;
  userId: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
}

export interface RefreshTokenRepository {
  create(tx: Tx, token: NewRefreshToken): Promise<void>;
  findByHash(tx: Tx, hash: string): Promise<RefreshTokenRecord | null>;
  rotate(tx: Tx, id: string, replacedBy: string, rotatedAt: Date): Promise<void>;
  revokeFamily(tx: Tx, familyId: string, at: Date): Promise<void>;
  revoke(tx: Tx, id: string, at: Date): Promise<void>;
  revokeAllForUser(tx: Tx, userId: string, at: Date): Promise<void>;
  deleteExpired(tx: Tx, before: Date, limit: number): Promise<number>;
}

export const REFRESH_TOKEN_REPOSITORY = Symbol('REFRESH_TOKEN_REPOSITORY');
