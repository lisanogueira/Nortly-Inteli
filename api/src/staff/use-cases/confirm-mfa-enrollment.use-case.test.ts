import { staffKit } from '../../../test/staff-setup';
import { recoveryCodeHash } from '../domain/recovery-codes';
import { totpCode, totpStep } from '../domain/totp';
import { csrfTokenFor } from '../staff-sessions';
import { ConfirmMfaEnrollmentUseCase } from './confirm-mfa-enrollment.use-case';
import { StartMfaEnrollmentUseCase } from './start-mfa-enrollment.use-case';

function setup() {
  const kit = staffKit();
  const start = new StartMfaEnrollmentUseCase(
    kit.database,
    kit.staffSessions,
    kit.mfa,
    kit.cipher,
    kit.clock,
  );
  const useCase = new ConfirmMfaEnrollmentUseCase(
    kit.database,
    kit.staffSessions,
    kit.mfa,
    kit.recoveryCodes,
    kit.cipher,
    kit.auditTrail,
    kit.clock,
  );
  async function pendingMember() {
    const member = await kit.addMember('reviewer');
    const issued = await kit.openSession(member.id, { stage: 'mfa_pending' });
    const { otpauthUri } = await start.execute(issued.token);
    const secret = new URL(otpauthUri).searchParams.get('secret') ?? '';
    return { member, issued, secret };
  }
  return { ...kit, useCase, pendingMember };
}

it('activates the factor, issues recovery codes and promotes the session', async () => {
  const { useCase, pendingMember, mfa, recoveryCodes, sessions, clock, audits } = setup();
  const { member, issued, secret } = await pendingMember();
  const at = clock.now();

  const result = await useCase.execute({
    token: issued.token,
    code: totpCode(secret, at),
    requestId: 'req-1',
  });

  expect(result.recoveryCodes).toHaveLength(10);
  const stored = recoveryCodes.forMember(member.id).map((row) => row.codeHash);
  expect(stored.sort()).toEqual(result.recoveryCodes.map(recoveryCodeHash).sort());
  expect(mfa.factors.get(member.id)).toMatchObject({
    pendingSecret: null,
    enrolledAt: at,
    lastUsedStep: totpStep(at),
  });
  expect(result.token).not.toBe(issued.token);
  expect(result.session).toMatchObject({
    stage: 'active',
    member: { role: 'reviewer' },
    csrfToken: csrfTokenFor(result.token),
    recentMfaUntil: new Date(at.getTime() + 10 * 60_000).toISOString(),
  });
  expect(sessions.get(issued.session.id)).toMatchObject({
    stage: 'active',
    mfaVerifiedAt: at,
    mfaFailures: 0,
  });
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'staff.mfa_enrolled',
      actorId: member.id,
      targetType: 'staff_member',
      targetId: member.id,
      requestId: 'req-1',
    }),
  ]);
});

it('replaces recovery codes left from an earlier factor', async () => {
  const { useCase, pendingMember, recoveryCodes, clock, database } = setup();
  const { member, issued, secret } = await pendingMember();
  await database.transaction((tx) =>
    recoveryCodes.replaceAll(tx, member.id, [{ id: 'old', codeHash: 'old-hash' }]),
  );

  await useCase.execute({
    token: issued.token,
    code: totpCode(secret, clock.now()),
    requestId: null,
  });

  expect(recoveryCodes.forMember(member.id).map((row) => row.id)).not.toContain('old');
  expect(recoveryCodes.forMember(member.id)).toHaveLength(10);
});

it('counts a wrong code as a failure and keeps the factor pending', async () => {
  const { useCase, pendingMember, mfa, sessions } = setup();
  const { member, issued } = await pendingMember();

  await expect(
    useCase.execute({ token: issued.token, code: '000000', requestId: null }),
  ).rejects.toMatchObject({ status: 422, code: 'mfa_invalid_code' });

  expect(sessions.get(issued.session.id)).toMatchObject({ mfaFailures: 1, stage: 'mfa_pending' });
  expect(mfa.factors.get(member.id)?.enrolledAt).toBeNull();
});

it('revokes the session on the fifth failure', async () => {
  const { useCase, pendingMember, sessions } = setup();
  const { issued } = await pendingMember();
  const attempt = () => useCase.execute({ token: issued.token, code: '000000', requestId: null });

  for (let i = 0; i < 4; i += 1) await expect(attempt()).rejects.toMatchObject({ status: 422 });
  await expect(attempt()).rejects.toMatchObject({ status: 401, code: 'admin_session_expired' });

  expect(sessions.get(issued.session.id)?.revokedAt).not.toBeNull();
});

it('refuses when enrollment was not started', async () => {
  const { useCase, addMember, openSession } = setup();
  const member = await addMember('reviewer');
  const issued = await openSession(member.id, { stage: 'mfa_pending' });

  await expect(
    useCase.execute({ token: issued.token, code: '123456', requestId: null }),
  ).rejects.toMatchObject({ status: 409, code: 'mfa_enrollment_not_started' });
});

it('refuses a member who already confirmed a factor', async () => {
  const { useCase, addMember, openSession, enrollTotp, clock } = setup();
  const member = await addMember('reviewer');
  const secret = enrollTotp(member.id);
  const issued = await openSession(member.id, { stage: 'mfa_pending' });

  await expect(
    useCase.execute({ token: issued.token, code: totpCode(secret, clock.now()), requestId: null }),
  ).rejects.toMatchObject({ status: 409, code: 'mfa_already_enrolled' });
});
