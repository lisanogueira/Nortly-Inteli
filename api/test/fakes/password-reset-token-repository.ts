import type {
  NewPasswordResetToken,
  PasswordResetTokenRecord,
  PasswordResetTokenRepository,
} from '../../src/auth/interfaces/password-reset-token.repository';

export class FakePasswordResetTokenRepository implements PasswordResetTokenRepository {
  readonly tokens = new Map<string, PasswordResetTokenRecord>();
  private readonly byHash = new Map<string, string>();

  create(_tx: unknown, token: NewPasswordResetToken): Promise<void> {
    this.add(token.tokenHash, { id: token.id, userId: token.userId, expiresAt: token.expiresAt });
    return Promise.resolve();
  }

  add(
    tokenHash: string,
    record: Pick<PasswordResetTokenRecord, 'id' | 'userId' | 'expiresAt'> &
      Partial<Pick<PasswordResetTokenRecord, 'usedAt'>>,
  ): void {
    this.tokens.set(record.id, { usedAt: null, ...record });
    this.byHash.set(tokenHash, record.id);
  }

  findByHash(_tx: unknown, tokenHash: string): Promise<PasswordResetTokenRecord | null> {
    const id = this.byHash.get(tokenHash);
    const found = id ? this.tokens.get(id) : undefined;
    return Promise.resolve(found ? { ...found } : null);
  }

  markUsed(_tx: unknown, id: string, at: Date): Promise<boolean> {
    const token = this.tokens.get(id);
    if (!token) return Promise.resolve(false);
    if (token.usedAt !== null) return Promise.resolve(false);
    token.usedAt = at;
    return Promise.resolve(true);
  }

  invalidateOpenForUser(_tx: unknown, userId: string, at: Date): Promise<void> {
    for (const token of this.tokens.values()) {
      if (token.userId === userId && token.usedAt === null) token.usedAt = at;
    }
    return Promise.resolve();
  }
}
