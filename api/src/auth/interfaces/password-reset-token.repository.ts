import type { Tx } from '../../database/tx';

export interface NewPasswordResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

export interface PasswordResetTokenRecord {
  id: string;
  userId: string;
  expiresAt: Date;
  usedAt: Date | null;
}

export interface PasswordResetTokenRepository {
  create(tx: Tx, token: NewPasswordResetToken): Promise<void>;
  findByHash(tx: Tx, tokenHash: string): Promise<PasswordResetTokenRecord | null>;
  markUsed(tx: Tx, id: string, at: Date): Promise<boolean>;
  invalidateOpenForUser(tx: Tx, userId: string, at: Date): Promise<void>;
}

export const PASSWORD_RESET_TOKEN_REPOSITORY = Symbol('PASSWORD_RESET_TOKEN_REPOSITORY');
