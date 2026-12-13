import { Inject, Injectable } from '@nestjs/common';
import { UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { hashToken } from '../../common/ids';
import { DatabaseService } from '../../database/database.service';
import { AccessCache } from '../access-cache';
import { PASSWORD_HASHER, type PasswordHasher } from '../interfaces/password-hasher';
import {
  PASSWORD_RESET_TOKEN_REPOSITORY,
  type PasswordResetTokenRepository,
} from '../interfaces/password-reset-token.repository';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from '../interfaces/refresh-token.repository';
import { USER_REPOSITORY, type UserRepository } from '../interfaces/user.repository';

export interface ResetPasswordInput {
  token: string;
  password: string;
}

function invalidToken(): UnprocessableError {
  return new UnprocessableError('reset_token_invalid', 'The reset link is invalid or expired');
}

@Injectable()
export class ResetPasswordUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_RESET_TOKEN_REPOSITORY)
    private readonly resetTokens: PasswordResetTokenRepository,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(AccessCache) private readonly accessCache: Pick<AccessCache, 'invalidate'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(input: ResetPasswordInput): Promise<void> {
    const passwordHash = await this.hasher.hash(input.password);
    const userId = await this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const token = await this.resetTokens.findByHash(tx, hashToken(input.token));
      if (!token) throw invalidToken();
      if (token.usedAt !== null || token.expiresAt.getTime() <= now.getTime()) {
        throw invalidToken();
      }
      if (!(await this.users.isOpen(tx, token.userId))) throw invalidToken();
      if (!(await this.resetTokens.markUsed(tx, token.id, now))) throw invalidToken();
      await this.users.changePassword(tx, token.userId, { passwordHash, changedAt: now });
      await this.resetTokens.invalidateOpenForUser(tx, token.userId, now);
      await this.refreshTokens.revokeAllForUser(tx, token.userId, now);
      return token.userId;
    });
    this.accessCache.invalidate(userId);
  }
}
