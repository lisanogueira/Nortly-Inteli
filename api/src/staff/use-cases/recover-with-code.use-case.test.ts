import { staffKit } from '../../../test/staff-setup';
import { recoveryCodeHash } from '../domain/recovery-codes';
import { RecoverWithCodeUseCase } from './recover-with-code.use-case';

function setup() {
  const kit = staffKit();
  const useCase = new RecoverWithCodeUseCase(
    kit.database,
    kit.staffSessions,
    kit.mfa,
    kit.recoveryCodes,
    kit.auditTrail,
    kit.clock,
  );
  async function enrolledMember() {
    const member = await kit.addMember('founder');
    kit.enrollTotp(member.id);
    await kit.database.transaction((tx) =>
      kit.recoveryCodes.replaceAll(tx, member.id, [
        { id: 'code-1', codeHash: recoveryCodeHash('aaaa-bbbb') },
        { id: 'code-2', codeHash: recoveryCodeHash('cccc-dddd') },
      ]),
    );
    const issued = await kit.openSession(member.id, { stage: 'mfa_pending' });
    return { member, issued };
  }
  return { ...kit, useCase, enrolledMember };
}

it('consumes the code, drops the factor and asks for a new enrollment', async () => {
  const { useCase, enrolledMember, mfa, recoveryCodes, sessions, audits } = setup();
  const { member, issued } = await enrolledMember();

  const result = await useCase.execute({
    token: issued.token,
    recoveryCode: 'AAAA-BBBB',
    requestId: 'req-1',
  });

  expect(result.session).toMatchObject({ stage: 'mfa_enrollment', capabilities: [] });
  expect(mfa.factors.get(member.id)).toMatchObject({ secret: null, enrolledAt: null });
  expect(recoveryCodes.forMember(member.id)).toEqual([]);
  expect(sessions.get(issued.session.id)).toMatchObject({
    stage: 'mfa_pending',
    revokedAt: null,
    mfaFailures: 0,
  });
  expect(audits.actions()).toEqual(['staff.mfa_recovered']);
});

it('revokes the member other sessions but keeps the current one', async () => {
  const { useCase, enrolledMember, openSession, sessions } = setup();
  const { member, issued } = await enrolledMember();
  const other = await openSession(member.id);

  await useCase.execute({ token: issued.token, recoveryCode: 'aaaa-bbbb', requestId: null });

  expect(sessions.get(other.session.id)?.revokedAt).not.toBeNull();
  expect(sessions.get(issued.session.id)?.revokedAt).toBeNull();
});

it('does not accept a used code after a new enrollment', async () => {
  const { useCase, enrolledMember, recoveryCodes, enrollTotp, database } = setup();
  const { member, issued } = await enrolledMember();
  await useCase.execute({ token: issued.token, recoveryCode: 'aaaa-bbbb', requestId: null });
  enrollTotp(member.id);
  await database.transaction((tx) =>
    recoveryCodes.replaceAll(tx, member.id, [
      { id: 'code-3', codeHash: recoveryCodeHash('eeee-ffff') },
    ]),
  );

  await expect(
    useCase.execute({ token: issued.token, recoveryCode: 'aaaa-bbbb', requestId: null }),
  ).rejects.toMatchObject({ status: 422, code: 'mfa_invalid_code' });
});

it('counts a wrong code as a failure and revokes on the fifth', async () => {
  const { useCase, enrolledMember, sessions } = setup();
  const { issued } = await enrolledMember();
  const attempt = () =>
    useCase.execute({ token: issued.token, recoveryCode: 'zzzz-zzzz', requestId: null });

  for (let i = 0; i < 4; i += 1) await expect(attempt()).rejects.toMatchObject({ status: 422 });
  await expect(attempt()).rejects.toMatchObject({ status: 401, code: 'admin_session_expired' });

  expect(sessions.get(issued.session.id)?.revokedAt).not.toBeNull();
});

it('refuses a member without a confirmed factor', async () => {
  const { useCase, addMember, openSession } = setup();
  const member = await addMember('founder');
  const issued = await openSession(member.id, { stage: 'mfa_pending' });

  await expect(
    useCase.execute({ token: issued.token, recoveryCode: 'aaaa-bbbb', requestId: null }),
  ).rejects.toMatchObject({ status: 409, code: 'mfa_not_enrolled' });
});
