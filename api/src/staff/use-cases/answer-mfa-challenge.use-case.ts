import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { SECRET_CIPHER, type SecretCipher } from '../interfaces/secret-cipher';
import { STAFF_MFA_REPOSITORY, type StaffMfaRepository } from '../interfaces/staff-mfa.repository';
import {
  acceptTotp,
  failMfaAttempt,
  loadStaffSession,
  settleMfaOutcome,
  verifyStaffSession,
  type MfaCodeAttempt,
  type MfaOutcome,
  type VerifiedStaffSession,
} from '../mfa-attempts';
import { StaffSessions } from '../staff-sessions';

@Injectable()
export class AnswerMfaChallengeUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
    @Inject(STAFF_MFA_REPOSITORY) private readonly mfa: StaffMfaRepository,
    @Inject(SECRET_CIPHER) private readonly cipher: SecretCipher,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(input: MfaCodeAttempt): Promise<VerifiedStaffSession> {
    const at = this.clock.now();
    const outcome = await this.database.transaction(
      async (tx): Promise<MfaOutcome<VerifiedStaffSession>> => {
        const found = await loadStaffSession(tx, this.sessions, input.token, at, 'mfa_pending');
        const { member } = found;
        const accepted = await acceptTotp(tx, this.mfa, this.cipher, member.id, input.code, at);
        if (!accepted) return failMfaAttempt(tx, this.sessions, found.session.id, at);
        const verified = await verifyStaffSession(tx, this.sessions, found, at);
        await this.audit.record(tx, {
          actorId: member.id,
          actorRole: member.role,
          action: 'staff.mfa_verified',
          targetType: 'staff_member',
          targetId: member.id,
          requestId: input.requestId,
          at,
        });
        return { ok: true, value: verified };
      },
    );
    return settleMfaOutcome(outcome);
  }
}
