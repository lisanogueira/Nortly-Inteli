import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import type { AdminSessionResponse } from '../dtos/mfa.dto';
import { SECRET_CIPHER, type SecretCipher } from '../interfaces/secret-cipher';
import { STAFF_MFA_REPOSITORY, type StaffMfaRepository } from '../interfaces/staff-mfa.repository';
import type { StaffSessionMfaState } from '../interfaces/staff-session.repository';
import {
  acceptTotp,
  currentSessionView,
  failMfaAttempt,
  loadStaffSession,
  settleMfaOutcome,
  type MfaCodeAttempt,
  type MfaOutcome,
} from '../mfa-attempts';
import { StaffSessions } from '../staff-sessions';

@Injectable()
export class StepUpUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
    @Inject(STAFF_MFA_REPOSITORY) private readonly mfa: StaffMfaRepository,
    @Inject(SECRET_CIPHER) private readonly cipher: SecretCipher,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(input: MfaCodeAttempt): Promise<AdminSessionResponse> {
    const at = this.clock.now();
    const outcome = await this.database.transaction(
      async (tx): Promise<MfaOutcome<AdminSessionResponse>> => {
        const found = await loadStaffSession(tx, this.sessions, input.token, at, 'active');
        const { member, session } = found;
        const accepted = await acceptTotp(tx, this.mfa, this.cipher, member.id, input.code, at);
        if (!accepted) return failMfaAttempt(tx, this.sessions, session.id, at);
        const state: StaffSessionMfaState = { stage: 'active', mfaVerifiedAt: at, mfaFailures: 0 };
        await this.sessions.setMfaState(tx, session.id, state);
        await this.audit.record(tx, {
          actorId: member.id,
          actorRole: member.role,
          action: 'staff.mfa_stepped_up',
          targetType: 'staff_member',
          targetId: member.id,
          requestId: input.requestId,
          at,
        });
        const view = currentSessionView(
          { member, session: { ...session, ...state } },
          input.token ?? '',
          true,
        );
        return { ok: true, value: { session: view } };
      },
    );
    return settleMfaOutcome(outcome);
  }
}
