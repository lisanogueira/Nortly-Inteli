import { staffKit } from '../../../test/staff-setup';
import { recoveryCodeHash } from '../domain/recovery-codes';
import { RegenerateRecoveryCodesUseCase } from './regenerate-recovery-codes.use-case';

function setup() {
  const kit = staffKit();
  const useCase = new RegenerateRecoveryCodesUseCase(
    kit.database,
    kit.staffSessions,
    kit.mfa,
    kit.recoveryCodes,
    kit.auditTrail,
    kit.clock,
  );
  return { ...kit, useCase };
}

it('replaces every previous code with ten new ones', async () => {
  const { useCase, addMember, openSession, enrollTotp, recoveryCodes, database, audits } = setup();
  const member = await addMember('reviewer');
  enrollTotp(member.id);
  await database.transaction((tx) =>
    recoveryCodes.replaceAll(tx, member.id, [{ id: 'old', codeHash: 'old-hash' }]),
  );
  const issued = await openSession(member.id);

  const result = await useCase.execute({ token: issued.token, requestId: 'req-1' });

  expect(result.recoveryCodes).toHaveLength(10);
  const hashes = recoveryCodes.forMember(member.id).map((row) => row.codeHash);
  expect(hashes.sort()).toEqual(result.recoveryCodes.map(recoveryCodeHash).sort());
  expect(audits.actions()).toEqual(['staff.recovery_codes_regenerated']);
});

it('requires a recent second factor', async () => {
  const { useCase, addMember, openSession, enrollTotp, clock } = setup();
  const member = await addMember('reviewer');
  enrollTotp(member.id);
  const issued = await openSession(member.id);
  clock.advance(11 * 60_000);

  await expect(useCase.execute({ token: issued.token, requestId: null })).rejects.toMatchObject({
    status: 403,
    code: 'recent_mfa_required',
  });
});

it('requires an active session', async () => {
  const { useCase, addMember, openSession } = setup();
  const member = await addMember('reviewer');
  const issued = await openSession(member.id, { stage: 'mfa_pending' });

  await expect(useCase.execute({ token: issued.token, requestId: null })).rejects.toMatchObject({
    status: 403,
    code: 'mfa_required',
  });
});
