import { Inject, Injectable } from '@nestjs/common';
import { AuditTrail } from '../../audit';
import { ForbiddenError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { hasRecentMfa } from '../domain/session-expiry';
import type { RecoveryCodesResponse } from '../dtos/mfa.dto';
import { STAFF_MFA_REPOSITORY, type StaffMfaRepository } from '../interfaces/staff-mfa.repository';
import {
  STAFF_RECOVERY_CODE_REPOSITORY,
  type StaffRecoveryCodeRepository,
} from '../interfaces/staff-recovery-code.repository';
import { enrolledFactor, issueRecoveryCodes, loadStaffSession } from '../mfa-attempts';
import { StaffSessions } from '../staff-sessions';

export interface RegenerateRecoveryCodesInput {
  token: string | undefined;
  requestId: string | null;
}

@Injectable()
export class RegenerateRecoveryCodesUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
    @Inject(STAFF_MFA_REPOSITORY) private readonly mfa: StaffMfaRepository,
    @Inject(STAFF_RECOVERY_CODE_REPOSITORY)
    private readonly recoveryCodes: StaffRecoveryCodeRepository,
    @Inject(AuditTrail) private readonly audit: Pick<AuditTrail, 'record'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(input: RegenerateRecoveryCodesInput): Promise<RecoveryCodesResponse> {
    const at = this.clock.now();
    return this.database.transaction(async (tx) => {
      const { member, session } = await loadStaffSession(
        tx,
        this.sessions,
        input.token,
        at,
        'active',
      );
      if (!hasRecentMfa(session.mfaVerifiedAt, at)) {
        throw new ForbiddenError('recent_mfa_required', 'Recent second factor required');
      }
      enrolledFactor(await this.mfa.findByMember(tx, member.id));
      const recoveryCodes = await issueRecoveryCodes(tx, this.recoveryCodes, member.id);
      await this.audit.record(tx, {
        actorId: member.id,
        actorRole: member.role,
        action: 'staff.recovery_codes_regenerated',
        targetType: 'staff_member',
        targetId: member.id,
        requestId: input.requestId,
        at,
      });
      return { recoveryCodes };
    });
  }
}
