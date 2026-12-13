import { Inject, Injectable } from '@nestjs/common';
import { ConflictError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { generateSecret, otpauthUri } from '../domain/totp';
import type { MfaEnrollmentResponse } from '../dtos/mfa.dto';
import { SECRET_CIPHER, type SecretCipher } from '../interfaces/secret-cipher';
import { STAFF_MFA_REPOSITORY, type StaffMfaRepository } from '../interfaces/staff-mfa.repository';
import { loadStaffSession } from '../mfa-attempts';
import { StaffSessions } from '../staff-sessions';

@Injectable()
export class StartMfaEnrollmentUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
    @Inject(STAFF_MFA_REPOSITORY) private readonly mfa: StaffMfaRepository,
    @Inject(SECRET_CIPHER) private readonly cipher: SecretCipher,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(token: string | undefined): Promise<MfaEnrollmentResponse> {
    const at = this.clock.now();
    return this.database.transaction(async (tx) => {
      const { member } = await loadStaffSession(tx, this.sessions, token, at, 'mfa_pending');
      const factor = await this.mfa.findByMember(tx, member.id);
      if (factor !== null && factor.enrolledAt !== null) {
        throw new ConflictError('mfa_already_enrolled', 'Second factor already enrolled');
      }
      const secret = generateSecret();
      await this.mfa.savePending(tx, member.id, this.cipher.encrypt(secret));
      return { otpauthUri: otpauthUri(secret, member.email) };
    });
  }
}
