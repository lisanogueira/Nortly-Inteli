import type {
  NewRefreshToken,
  RefreshTokenRecord,
  RefreshTokenRepository,
} from '../../src/auth/interfaces/refresh-token.repository';

export interface StoredRefreshToken extends RefreshTokenRecord {
  tokenHash: string;
}

function toRecord(token: StoredRefreshToken): RefreshTokenRecord {
  return {
    id: token.id,
    userId: token.userId,
    familyId: token.familyId,
    expiresAt: token.expiresAt,
    revokedAt: token.revokedAt,
    replacedBy: token.replacedBy,
    rotatedAt: token.rotatedAt,
  };
}

export class FakeRefreshTokenRepository implements RefreshTokenRepository {
  readonly tokens: StoredRefreshToken[] = [];
  readonly deleteExpiredLimits: number[] = [];

  create(_tx: unknown, token: NewRefreshToken): Promise<void> {
    this.tokens.push({ ...token, revokedAt: null, replacedBy: null, rotatedAt: null });
    return Promise.resolve();
  }

  findByHash(_tx: unknown, hash: string): Promise<RefreshTokenRecord | null> {
    const token = this.tokens.find((candidate) => candidate.tokenHash === hash);
    return Promise.resolve(token ? toRecord(token) : null);
  }

  rotate(_tx: unknown, id: string, replacedBy: string, rotatedAt: Date): Promise<void> {
    const token = this.tokens.find((candidate) => candidate.id === id);
    if (token) {
      token.replacedBy = replacedBy;
      token.rotatedAt = rotatedAt;
    }
    return Promise.resolve();
  }

  revokeFamily(_tx: unknown, familyId: string, at: Date): Promise<void> {
    for (const token of this.tokens) {
      if (token.familyId === familyId) token.revokedAt ??= at;
    }
    return Promise.resolve();
  }

  revoke(_tx: unknown, id: string, at: Date): Promise<void> {
    const token = this.tokens.find((candidate) => candidate.id === id);
    if (token) token.revokedAt ??= at;
    return Promise.resolve();
  }

  revokeAllForUser(_tx: unknown, userId: string, at: Date): Promise<void> {
    for (const token of this.tokens) {
      if (token.userId === userId) token.revokedAt ??= at;
    }
    return Promise.resolve();
  }

  deleteExpired(_tx: unknown, before: Date, limit: number): Promise<number> {
    this.deleteExpiredLimits.push(limit);
    const doomed = this.tokens
      .filter((token) => token.expiresAt < before)
      .sort((a, b) => a.expiresAt.getTime() - b.expiresAt.getTime())
      .slice(0, limit);
    for (const token of doomed) this.tokens.splice(this.tokens.indexOf(token), 1);
    return Promise.resolve(doomed.length);
  }
}
