import {
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
  UnprocessableError,
} from '../common/app-error';
import { newId } from '../common/ids';
import type { StaffStage } from '../common/staff-principal';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { adminSessionView, type AdminSessionView } from './domain/admin-session-view';
import { generateRecoveryCodes, recoveryCodeHash } from './domain/recovery-codes';
import { verifyTotp } from './domain/totp';
import type { SecretCipher } from './interfaces/secret-cipher';
import type { StaffMfaRecord, StaffMfaRepository } from './interfaces/staff-mfa.repository';
import type { StaffRecoveryCodeRepository } from './interfaces/staff-recovery-code.repository';
import type { StaffSessionWithMember } from './interfaces/staff-session.repository';
import { csrfTokenFor, type StaffSessions } from './staff-sessions';

export interface MfaFailure {
  revoked: boolean;
}

export type MfaOutcome<T> = { ok: true; value: T } | { ok: false; failure: MfaFailure };

export interface EnrolledFactor {
  secret: string;
  lastUsedStep: number | null;
}

export interface MfaCodeAttempt {
  token: string | undefined;
  code: string;
  requestId: string | null;
}

export interface VerifiedStaffSession {
  token: string;
  session: AdminSessionView;
}

export async function loadStaffSession(
  tx: Tx,
  sessions: StaffSessions,
  token: string | undefined,
  at: Date,
  stage: StaffStage,
): Promise<StaffSessionWithMember> {
  const found = await sessions.findActive(tx, token ?? '', at);
  if (!found) throw new UnauthorizedError('admin_session_expired', 'Admin session expired');
  if (found.session.stage !== stage) {
    throw stage === 'active'
      ? new ForbiddenError('mfa_required', 'Second factor required')
      : new ForbiddenError('forbidden', 'Second factor already verified');
  }
  return found;
}

export function enrolledFactor(factor: StaffMfaRecord | null): EnrolledFactor {
  const secret = factor?.enrolledAt ? factor.secret : null;
  if (!factor || secret === null) {
    throw new ConflictError('mfa_not_enrolled', 'Second factor not enrolled');
  }
  return { secret, lastUsedStep: factor.lastUsedStep };
}

export async function acceptTotp(
  tx: Tx,
  mfa: StaffMfaRepository,
  cipher: SecretCipher,
  memberId: string,
  code: string,
  at: Date,
): Promise<boolean> {
  const factor = enrolledFactor(await mfa.findByMember(tx, memberId));
  const step = verifyTotp(cipher.decrypt(factor.secret), code, at, factor.lastUsedStep);
  return step !== null && (await mfa.claimStep(tx, memberId, step));
}

export async function failMfaAttempt<T>(
  tx: Tx,
  sessions: StaffSessions,
  sessionId: string,
  at: Date,
): Promise<MfaOutcome<T>> {
  const failures = await sessions.recordMfaFailure(tx, sessionId);
  const revoked = failures >= productRules.adminMfaMaxFailures;
  if (revoked) await sessions.revoke(tx, sessionId, at);
  return { ok: false, failure: { revoked } };
}

export function settleMfaOutcome<T>(outcome: MfaOutcome<T>): T {
  if (outcome.ok) return outcome.value;
  if (outcome.failure.revoked) {
    throw new UnauthorizedError('admin_session_expired', 'Too many second factor failures');
  }
  throw new UnprocessableError('mfa_invalid_code', 'Invalid second factor code');
}

export async function issueRecoveryCodes(
  tx: Tx,
  repository: StaffRecoveryCodeRepository,
  memberId: string,
): Promise<string[]> {
  const codes = generateRecoveryCodes();
  await repository.replaceAll(
    tx,
    memberId,
    codes.map((code) => ({ id: newId(), codeHash: recoveryCodeHash(code) })),
  );
  return codes;
}

export async function verifyStaffSession(
  tx: Tx,
  sessions: StaffSessions,
  found: StaffSessionWithMember,
  at: Date,
): Promise<VerifiedStaffSession> {
  const { token, csrfToken } = await sessions.rotate(tx, found.session.id);
  await sessions.setMfaState(tx, found.session.id, {
    stage: 'active',
    mfaVerifiedAt: at,
    mfaFailures: 0,
  });
  return {
    token,
    session: adminSessionView({
      session: { ...found.session, stage: 'active', mfaVerifiedAt: at },
      member: found.member,
      mfaEnrolled: true,
      csrfToken,
    }),
  };
}

export function currentSessionView(
  found: StaffSessionWithMember,
  token: string,
  mfaEnrolled: boolean,
): AdminSessionView {
  return adminSessionView({
    session: found.session,
    member: found.member,
    mfaEnrolled,
    csrfToken: csrfTokenFor(token),
  });
}
