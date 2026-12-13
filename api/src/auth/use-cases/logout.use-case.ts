import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { hashToken } from '../../common/ids';
import { DatabaseService } from '../../database/database.service';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from '../interfaces/refresh-token.repository';

@Injectable()
export class LogoutUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(raw: string | undefined): Promise<void> {
    if (raw === undefined || raw === '') return;
    await this.database.transaction(async (tx) => {
      const token = await this.refreshTokens.findByHash(tx, hashToken(raw));
      if (token) await this.refreshTokens.revokeFamily(tx, token.familyId, this.clock.now());
    });
  }
}
