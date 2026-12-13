import { Inject, Injectable } from '@nestjs/common';
import { UnauthorizedError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { adminSessionView } from '../domain/admin-session-view';
import type { AdminSession } from '../dtos/admin-session.dto';
import { STAFF_MFA_REPOSITORY, type StaffMfaRepository } from '../interfaces/staff-mfa.repository';
import { csrfTokenFor, StaffSessions } from '../staff-sessions';

@Injectable()
export class GetAdminSessionUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
    @Inject(STAFF_MFA_REPOSITORY) private readonly mfa: StaffMfaRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(token: string | undefined): Promise<AdminSession> {
    const at = this.clock.now();
    const raw = token ?? '';
    return this.database.transaction(async (tx) => {
      const found = await this.sessions.findActive(tx, raw, at);
      if (!found) throw new UnauthorizedError('admin_session_expired', 'Admin session expired');
      const factor =
        found.session.stage === 'active' ? null : await this.mfa.findByMember(tx, found.member.id);
      return adminSessionView({
        session: found.session,
        member: found.member,
        mfaEnrolled: (factor?.enrolledAt ?? null) !== null,
        csrfToken: csrfTokenFor(raw),
      });
    });
  }
}
