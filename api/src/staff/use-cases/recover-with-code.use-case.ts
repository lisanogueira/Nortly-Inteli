import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail } from '../../audit';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { recoveryCodeHash } from '../domain/recovery-codes';
import type { AdminSessionResponse } from '../dtos/mfa.dto';
import { STAFF_MFA_REPOSITORY, type StaffMfaRepository } from '../interfaces/staff-mfa.repository';
import {
  STAFF_RECOVERY_CODE_REPOSITORY,
  type StaffRecoveryCodeRepository,
} from '../interfaces/staff-recovery-code.repository';
import type { StaffSessionMfaState } from '../interfaces/staff-session.repository';
import {
  currentSessionView,
  enrolledFactor,
  failMfaAttempt,
  loadStaffSession,
  settleMfaOutcome,
  type MfaOutcome,
} from '../mfa-attempts';
import { StaffSessions } from '../staff-sessions';

export interface RecoveryAttempt {
  token: string | undefined;
  recoveryCode: string;
  requestId: string | null;
}

@Injectable()
export class RecoverWithCodeUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
    @Inject(STAFF_MFA_REPOSITORY) private readonly mfa: StaffMfaRepository,
    @Inject(STAFF_RECOVERY_CODE_REPOSITORY)
    private readonly recoveryCodes: StaffRecoveryCodeRepository,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(input: RecoveryAttempt): Promise<AdminSessionResponse> {
    const at = this.clock.now();
    const outcome = await this.database.transaction(
      async (tx): Promise<MfaOutcome<AdminSessionResponse>> => {
        const found = await loadStaffSession(tx, this.sessions, input.token, at, 'mfa_pending');
        const { member, session } = found;
        enrolledFactor(await this.mfa.findByMember(tx, member.id));
        const hash = recoveryCodeHash(input.recoveryCode);
        const consumed = await this.recoveryCodes.consume(tx, member.id, hash, at);
        if (!consumed) return failMfaAttempt(tx, this.sessions, session.id, at);
        await this.sessions.revokeAllFor(tx, member.id, at, { except: session.id });
        await this.mfa.clear(tx, member.id);
        await this.recoveryCodes.deleteAll(tx, member.id);
        const state: StaffSessionMfaState = {
          stage: 'mfa_pending',
          mfaVerifiedAt: null,
          mfaFailures: 0,
        };
        await this.sessions.setMfaState(tx, session.id, state);
        await this.audit.record(tx, {
          actorId: member.id,
          actorRole: member.role,
          action: 'staff.mfa_recovered',
          targetType: 'staff_member',
          targetId: member.id,
          requestId: input.requestId,
          at,
        });
        const view = currentSessionView(
          { member, session: { ...session, ...state } },
          input.token ?? '',
          false,
        );
        return { ok: true, value: { session: view } };
      },
    );
    return settleMfaOutcome(outcome);
  }
}
