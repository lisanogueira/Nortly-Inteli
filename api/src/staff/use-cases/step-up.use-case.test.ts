import { staffKit } from '../../../test/staff-setup';
import { totpCode } from '../domain/totp';
import { csrfTokenFor } from '../staff-sessions';
import { StepUpUseCase } from './step-up.use-case';

function setup() {
  const kit = staffKit();
  const useCase = new StepUpUseCase(
    kit.database,
    kit.staffSessions,
    kit.mfa,
    kit.cipher,
    kit.auditTrail,
    kit.clock,
  );
  async function staleMember() {
    const member = await kit.addMember('founder');
    const secret = kit.enrollTotp(member.id);
    const issued = await kit.openSession(member.id);
    kit.clock.advance(15 * 60_000);
    await kit.database.transaction((tx) =>
      kit.sessions.updateActivity(tx, issued.session.id, kit.clock.now()),
    );
    return { member, secret, issued };
  }
  return { ...kit, useCase, staleMember };
}

it('renews mfaVerifiedAt without rotating the token', async () => {
  const { useCase, staleMember, sessions, clock, audits } = setup();
  const { secret, issued } = await staleMember();
  const at = clock.now();

  const result = await useCase.execute({
    token: issued.token,
    code: totpCode(secret, at),
    requestId: null,
  });

  expect(result.session).toMatchObject({
    stage: 'active',
    csrfToken: csrfTokenFor(issued.token),
    recentMfaUntil: new Date(at.getTime() + 10 * 60_000).toISOString(),
  });
  expect(sessions.get(issued.session.id)).toMatchObject({
    tokenHash: issued.session.tokenHash,
    mfaVerifiedAt: at,
    mfaFailures: 0,
  });
  expect(audits.actions()).toEqual(['staff.mfa_stepped_up']);
});

it('refuses a code already used', async () => {
  const { useCase, staleMember, clock } = setup();
  const { secret, issued } = await staleMember();
  const code = totpCode(secret, clock.now());
  await useCase.execute({ token: issued.token, code, requestId: null });

  await expect(
    useCase.execute({ token: issued.token, code, requestId: null }),
  ).rejects.toMatchObject({ status: 422, code: 'mfa_invalid_code' });
});

it('revokes the session on the fifth failure', async () => {
  const { useCase, staleMember, sessions } = setup();
  const { issued } = await staleMember();
  const attempt = () => useCase.execute({ token: issued.token, code: '000000', requestId: null });

  for (let i = 0; i < 4; i += 1) await expect(attempt()).rejects.toMatchObject({ status: 422 });
  await expect(attempt()).rejects.toMatchObject({ status: 401, code: 'admin_session_expired' });

  expect(sessions.get(issued.session.id)?.revokedAt).not.toBeNull();
});

it('requires an active session', async () => {
  const { useCase, addMember, openSession, enrollTotp, clock } = setup();
  const member = await addMember('founder');
  const secret = enrollTotp(member.id);
  const issued = await openSession(member.id, { stage: 'mfa_pending' });

  await expect(
    useCase.execute({ token: issued.token, code: totpCode(secret, clock.now()), requestId: null }),
  ).rejects.toMatchObject({ status: 403, code: 'mfa_required' });
});
