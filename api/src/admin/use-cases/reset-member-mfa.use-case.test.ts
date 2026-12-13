import { founderActor } from '../../../test/admin-team-setup';
import { staffDirectoryKit } from '../../../test/staff-directory-setup';
import { ResetMemberMfaUseCase } from './reset-member-mfa.use-case';

const reason = 'Perdeu o aparelho do segundo fator';

async function setup() {
  const kit = staffDirectoryKit();
  const actor = await kit.addMember('founder');
  const member = await kit.addMember('reviewer');
  kit.enrollTotp(member.id);
  const useCase = new ResetMemberMfaUseCase(
    kit.database,
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.directory,
  );
  const run = (memberId: string, version = 1, key = 'key-00000001') =>
    useCase.execute({
      memberId,
      body: { reason, version },
      idempotencyKey: key,
      actor: { ...founderActor, id: actor.id },
    });
  return { ...kit, actor, member, run };
}

it('erases the factor and the recovery codes, ends the sessions and answers the view', async () => {
  const { run, member, mfa, recoveryCodes, openSession, sessions } = await setup();
  await recoveryCodes.replaceAll(null, member.id, [{ id: 'c1', codeHash: 'h1' }]);
  const opened = await openSession(member.id);
  await expect(run(member.id)).resolves.toMatchObject({
    id: member.id,
    mfaEnrolled: false,
    status: 'active',
    version: 2,
  });
  expect(mfa.factors.get(member.id)?.enrolledAt).toBeNull();
  expect(recoveryCodes.codes.size).toBe(0);
  expect(sessions.sessions.get(opened.session.id)?.revokedAt).not.toBeNull();
});

it('records team.member_mfa_reset with the reason and no secret', async () => {
  const { run, member, audits } = await setup();
  await run(member.id);
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'team.member_mfa_reset',
      targetId: member.id,
      reason,
      before: { mfaEnrolled: true, version: 1 },
      after: { mfaEnrolled: false, version: 2 },
    }),
  ]);
});

it('refuses resetting yourself with 422 self_reset', async () => {
  const { run, actor } = await setup();
  await expect(run(actor.id)).rejects.toMatchObject({ status: 422, code: 'self_reset' });
});

it('answers stale_version, member_revoked and 404', async () => {
  const { run, member, members, clock } = await setup();
  await expect(run(member.id, 9)).rejects.toMatchObject({ status: 409, code: 'stale_version' });
  await expect(run('missing', 1, 'key-00000002')).rejects.toMatchObject({ status: 404 });
  members.revoke(member.id, clock.now());
  await expect(run(member.id, 1, 'key-00000003')).rejects.toMatchObject({
    code: 'member_revoked',
  });
});

it('replays the same key', async () => {
  const { run, member, audits } = await setup();
  const first = await run(member.id);
  await expect(run(member.id)).resolves.toEqual(first);
  expect(audits.events).toHaveLength(1);
});
