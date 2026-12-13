import { staffKit } from '../../../test/staff-setup';
import { totpCode, totpStep } from '../domain/totp';
import { csrfTokenFor } from '../staff-sessions';
import { AnswerMfaChallengeUseCase } from './answer-mfa-challenge.use-case';

function setup() {
  const kit = staffKit();
  const useCase = new AnswerMfaChallengeUseCase(
    kit.database,
    kit.staffSessions,
    kit.mfa,
    kit.cipher,
    kit.auditTrail,
    kit.clock,
  );
  async function challengedMember() {
    const member = await kit.addMember('founder');
    const secret = kit.enrollTotp(member.id);
    const issued = await kit.openSession(member.id, { stage: 'mfa_pending' });
    return { member, secret, issued };
  }
  return { ...kit, useCase, challengedMember };
}

it('verifies the code, rotates the token and activates the session', async () => {
  const { useCase, challengedMember, sessions, mfa, clock, audits } = setup();
  const { member, secret, issued } = await challengedMember();
  const at = clock.now();
  await sessions.recordMfaFailure(undefined, issued.session.id);

  const result = await useCase.execute({
    token: issued.token,
    code: totpCode(secret, at),
    requestId: 'req-1',
  });

  expect(result.token).not.toBe(issued.token);
  expect(result.session).toMatchObject({
    stage: 'active',
    member: { role: 'founder' },
    csrfToken: csrfTokenFor(result.token),
  });
  expect(sessions.get(issued.session.id)).toMatchObject({
    stage: 'active',
    mfaVerifiedAt: at,
    mfaFailures: 0,
  });
  expect(mfa.factors.get(member.id)?.lastUsedStep).toBe(totpStep(at));
  expect(audits.actions()).toEqual(['staff.mfa_verified']);
});

it('refuses the same code twice', async () => {
  const { useCase, challengedMember, openSession, clock } = setup();
  const { member, secret, issued } = await challengedMember();
  const code = totpCode(secret, clock.now());
  await useCase.execute({ token: issued.token, code, requestId: null });
  const second = await openSession(member.id, { stage: 'mfa_pending' });

  await expect(
    useCase.execute({ token: second.token, code, requestId: null }),
  ).rejects.toMatchObject({ status: 422, code: 'mfa_invalid_code' });
});

it('counts failures and revokes the session on the fifth', async () => {
  const { useCase, challengedMember, sessions } = setup();
  const { issued } = await challengedMember();
  const attempt = () => useCase.execute({ token: issued.token, code: '000000', requestId: null });

  for (let i = 1; i <= 4; i += 1) {
    await expect(attempt()).rejects.toMatchObject({ status: 422, code: 'mfa_invalid_code' });
    expect(sessions.get(issued.session.id)?.mfaFailures).toBe(i);
  }
  await expect(attempt()).rejects.toMatchObject({ status: 401, code: 'admin_session_expired' });

  expect(sessions.get(issued.session.id)?.revokedAt).not.toBeNull();
});

it('refuses a member without a confirmed factor', async () => {
  const { useCase, addMember, openSession } = setup();
  const member = await addMember('founder');
  const issued = await openSession(member.id, { stage: 'mfa_pending' });

  await expect(
    useCase.execute({ token: issued.token, code: '123456', requestId: null }),
  ).rejects.toMatchObject({ status: 409, code: 'mfa_not_enrolled' });
});

it('refuses a session that is already active', async () => {
  const { useCase, addMember, openSession, enrollTotp, clock } = setup();
  const member = await addMember('founder');
  const secret = enrollTotp(member.id);
  const issued = await openSession(member.id);

  await expect(
    useCase.execute({ token: issued.token, code: totpCode(secret, clock.now()), requestId: null }),
  ).rejects.toMatchObject({ status: 403, code: 'forbidden' });
});
