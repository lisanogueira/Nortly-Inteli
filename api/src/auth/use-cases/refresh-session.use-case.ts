import { Inject, Injectable } from '@nestjs/common';
import { UnauthorizedError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { hashToken } from '../../common/ids';
import { DatabaseService } from '../../database/database.service';
import type { Tx } from '../../database/tx';
import { rotatedWithinReuseWindow } from '../domain/refresh-reuse-window';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRecord,
  type RefreshTokenRepository,
} from '../interfaces/refresh-token.repository';
import { USER_REPOSITORY, type UserRepository } from '../interfaces/user.repository';
import { SessionIssuer, type SessionTokens } from '../session-issuer';

type RefreshOutcome =
  | { kind: 'invalid' }
  | { kind: 'reused' }
  | { kind: 'expired' }
  | { kind: 'rotated'; tokens: SessionTokens };

@Injectable()
export class RefreshSessionUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository,
    @Inject(SessionIssuer) private readonly sessions: SessionIssuer,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(raw: string | undefined): Promise<SessionTokens> {
    if (raw === undefined || raw === '') {
      throw new UnauthorizedError('refresh_token_missing', 'Refresh token missing');
    }
    const outcome = await this.database.transaction((tx) => this.inspect(tx, raw));
    switch (outcome.kind) {
      case 'invalid':
        throw new UnauthorizedError('refresh_token_invalid', 'Invalid refresh token');
      case 'reused':
        throw new UnauthorizedError('refresh_token_reused', 'Refresh token reuse detected');
      case 'expired':
        throw new UnauthorizedError('refresh_token_expired', 'Refresh token expired');
      case 'rotated':
        return outcome.tokens;
    }
  }

  private async inspect(tx: Tx, raw: string): Promise<RefreshOutcome> {
    const now = this.clock.now();
    const current = await this.refreshTokens.findByHash(tx, hashToken(raw));
    if (!current) return { kind: 'invalid' };
    await this.sessions.assertAllowed(tx, current.userId);
    const rotated = current.replacedBy !== null;
    if (
      current.revokedAt !== null ||
      (rotated && !rotatedWithinReuseWindow(current.rotatedAt, now))
    ) {
      await this.refreshTokens.revokeFamily(tx, current.familyId, now);
      return { kind: 'reused' };
    }
    if (current.expiresAt.getTime() <= now.getTime()) return { kind: 'expired' };
    return this.issue(tx, current, rotated ? null : now);
  }

  private async issue(
    tx: Tx,
    current: RefreshTokenRecord,
    rotatedAt: Date | null,
  ): Promise<RefreshOutcome> {
    const user = await this.users.findById(tx, current.userId);
    if (!user || !(await this.users.isOpen(tx, user.id))) {
      await this.refreshTokens.revokeFamily(tx, current.familyId, this.clock.now());
      return { kind: 'invalid' };
    }
    const tokens = await this.sessions.issue(tx, user, current.familyId);
    if (rotatedAt !== null) {
      await this.refreshTokens.rotate(tx, current.id, tokens.refreshId, rotatedAt);
    }
    return { kind: 'rotated', tokens };
  }
}
