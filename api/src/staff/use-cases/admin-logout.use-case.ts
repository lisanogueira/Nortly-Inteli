import { Inject, Injectable } from '@nestjs/common';
import { ForbiddenError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { ENV, type Env } from '../../config/env';
import { DatabaseService } from '../../database/database.service';
import { sessionExpiry } from '../domain/session-expiry';
import { StaffSessions } from '../staff-sessions';

export interface AdminLogoutInput {
  token: string | undefined;
  origin: string | undefined;
}

@Injectable()
export class AdminLogoutUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
    @Inject(ENV) private readonly env: Pick<Env, 'ADMIN_ORIGINS'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(input: AdminLogoutInput): Promise<void> {
    const token = input.token ?? '';
    if (token.length === 0) return;
    const at = this.clock.now();
    await this.database.transaction(async (tx) => {
      const found = await this.sessions.findByToken(tx, token);
      if (!found) return;
      const live = sessionExpiry(found.session, found.member, at) === null;
      if (live && !this.allowedOrigin(input.origin)) {
        throw new ForbiddenError('origin_not_allowed', 'Origin not allowed');
      }
      await this.sessions.revoke(tx, found.session.id, at);
    });
  }

  private allowedOrigin(origin: string | undefined): boolean {
    return origin !== undefined && this.env.ADMIN_ORIGINS.includes(origin);
  }
}
