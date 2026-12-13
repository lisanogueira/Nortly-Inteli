import { newId } from '../src/common/ids';
import { generateSecret } from '../src/staff/domain/totp';
import type { StaffMemberRecord, StaffRole } from '../src/staff/interfaces/staff-member.repository';
import type { StaffSessionStage } from '../src/staff/interfaces/staff-session.repository';
import { AesSecretCipher } from '../src/staff/services/aes-secret-cipher';
import { StaffAccess } from '../src/staff/staff-access';
import { StaffSessions, type IssuedStaffSession } from '../src/staff/staff-sessions';
import { auditKit } from './audit-setup';
import { FakeStaffMemberRepository } from './fakes/staff-member-repository';
import { FakeStaffMfaRepository } from './fakes/staff-mfa-repository';
import { FakeStaffRecoveryCodeRepository } from './fakes/staff-recovery-code-repository';
import { FakeStaffSessionRepository } from './fakes/staff-session-repository';

export const adminOrigin = 'http://127.0.0.1:5181';

export interface KitSessionOptions {
  stage?: StaffSessionStage;
  mfaVerifiedAt?: Date | null;
}

export function staffKit() {
  const audit = auditKit();
  const members = new FakeStaffMemberRepository();
  const sessions = new FakeStaffSessionRepository(members);
  const mfa = new FakeStaffMfaRepository();
  const recoveryCodes = new FakeStaffRecoveryCodeRepository();
  const cipher = new AesSecretCipher({
    NODE_ENV: 'test',
    JWT_SECRET: 'test-secret-that-is-at-least-32-chars',
    ADMIN_MFA_ENCRYPTION_KEY: '0123456789abcdef'.repeat(4),
  });
  const staffSessions = new StaffSessions(sessions);
  const staffAccess = new StaffAccess(
    audit.database,
    staffSessions,
    { ADMIN_ORIGINS: [adminOrigin] },
    audit.clock,
  );

  async function addMember(role: StaffRole = 'founder'): Promise<StaffMemberRecord> {
    const id = newId();
    return audit.database.transaction((tx) =>
      members.insert(tx, {
        id,
        email: `${id}@nortly.dev`,
        name: role === 'founder' ? 'Fundadora' : 'Revisor',
        role,
        createdAt: audit.clock.now(),
      }),
    );
  }

  async function openSession(
    memberId: string,
    options: KitSessionOptions = {},
  ): Promise<IssuedStaffSession> {
    const at = audit.clock.now();
    const stage = options.stage ?? 'active';
    const issued = await audit.database.transaction((tx) =>
      staffSessions.open(tx, { memberId, at, stage }),
    );
    const defaultMfaVerifiedAt = stage === 'active' ? at : null;
    const mfaVerifiedAt =
      options.mfaVerifiedAt === undefined ? defaultMfaVerifiedAt : options.mfaVerifiedAt;
    const session = { ...issued.session, mfaVerifiedAt };
    sessions.sessions.set(session.id, session);
    return { ...issued, session };
  }

  function enrollTotp(memberId: string): string {
    const secret = generateSecret();
    mfa.enroll(memberId, audit.clock.now(), cipher.encrypt(secret));
    return secret;
  }

  return {
    ...audit,
    members,
    sessions,
    mfa,
    recoveryCodes,
    cipher,
    staffSessions,
    staffAccess,
    addMember,
    openSession,
    enrollTotp,
  };
}
