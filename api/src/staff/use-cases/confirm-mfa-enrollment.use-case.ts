import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail } from '../../audit';
import { ConflictError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { verifyTotp } from '../domain/totp';
import type { MfaEnrollmentConfirmation } from '../dtos/mfa.dto';
import { SECRET_CIPHER, type SecretCipher } from '../interfaces/secret-cipher';
import { STAFF_MFA_REPOSITORY, type StaffMfaRepository } from '../interfaces/staff-mfa.repository';
import {
  STAFF_RECOVERY_CODE_REPOSITORY,
  type StaffRecoveryCodeRepository,
} from '../interfaces/staff-recovery-code.repository';
import {
  failMfaAttempt,
  issueRecoveryCodes,
  loadStaffSession,
  settleMfaOutcome,
  verifyStaffSession,
  type MfaCodeAttempt,
  type MfaOutcome,
} from '../mfa-attempts';
import { StaffSessions } from '../staff-sessions';

export interface ConfirmedMfaEnrollment extends MfaEnrollmentConfirmation {
  token: string;
}

function alreadyEnrolled(): never {
  throw new ConflictError('mfa_already_enrolled', 'Second factor already enrolled');
}

@Injectable()
export class ConfirmMfaEnrollmentUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
    @Inject(STAFF_MFA_REPOSITORY) private readonly mfa: StaffMfaRepository,
    @Inject(STAFF_RECOVERY_CODE_REPOSITORY)
    private readonly recoveryCodes: StaffRecoveryCodeRepository,
    @Inject(SECRET_CIPHER) private readonly cipher: SecretCipher,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(input: MfaCodeAttempt): Promise<ConfirmedMfaEnrollment> {
    const at = this.clock.now();
    const outcome = await this.database.transaction(
      async (tx): Promise<MfaOutcome<ConfirmedMfaEnrollment>> => {
        const found = await loadStaffSession(tx, this.sessions, input.token, at, 'mfa_pending');
        const { member } = found;
        const factor = await this.mfa.findByMember(tx, member.id);
        if (factor !== null && factor.enrolledAt !== null) alreadyEnrolled();
        const pendingSecret = factor?.pendingSecret ?? null;
        if (pendingSecret === null) {
          throw new ConflictError(
            'mfa_enrollment_not_started',
            'Second factor enrollment not started',
          );
        }
        const step = verifyTotp(
          this.cipher.decrypt(pendingSecret),
          input.code,
          at,
          factor?.lastUsedStep ?? null,
        );
        if (step === null) return failMfaAttempt(tx, this.sessions, found.session.id, at);
        const activated = await this.mfa.activatePending(tx, {
          memberId: member.id,
          pendingSecret,
          enrolledAt: at,
          step,
        });
        if (!activated) alreadyEnrolled();
        const recoveryCodes = await issueRecoveryCodes(tx, this.recoveryCodes, member.id);
        const verified = await verifyStaffSession(tx, this.sessions, found, at);
        await this.audit.record(tx, {
          actorId: member.id,
          actorRole: member.role,
          action: 'staff.mfa_enrolled',
          targetType: 'staff_member',
          targetId: member.id,
          requestId: input.requestId,
          at,
        });
        return { ok: true, value: { ...verified, recoveryCodes } };
      },
    );
    return settleMfaOutcome(outcome);
  }
}
