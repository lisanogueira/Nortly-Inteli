import { founderActor } from '../../../test/admin-team-setup';
import { staffDirectoryKit } from '../../../test/staff-directory-setup';
import { RevokeMemberUseCase } from './revoke-member.use-case';

const reason = 'Saiu da equipe do Nortly';

async function setup() {
  const kit = staffDirectoryKit();
  const actor = await kit.addMember('founder');
  const reviewer = await kit.addMember('reviewer');
  const useCase = new RevokeMemberUseCase(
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
  return { ...kit, actor, reviewer, run };
}

it('revokes the member, ends the sessions and answers the view', async () => {
  const { run, reviewer, openSession, sessions } = await setup();
  const opened = await openSession(reviewer.id);
  await expect(run(reviewer.id)).resolves.toMatchObject({
    id: reviewer.id,
    status: 'revoked',
    version: 2,
  });
  expect(sessions.sessions.get(opened.session.id)?.revokedAt).not.toBeNull();
});

it('records team.member_revoked with the reason', async () => {
  const { run, reviewer, audits } = await setup();
  await run(reviewer.id);
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'team.member_revoked',
      targetId: reviewer.id,
      reason,
      before: { status: 'active', role: 'reviewer', version: 1 },
      after: { status: 'revoked', version: 2 },
    }),
  ]);
});

it('refuses revoking yourself, a revoked member and a stale version', async () => {
  const { run, actor, reviewer } = await setup();
  await expect(run(actor.id)).rejects.toMatchObject({ status: 422, code: 'self_change' });
  await expect(run(reviewer.id, 9, 'key-00000002')).rejects.toMatchObject({
    code: 'stale_version',
  });
  await run(reviewer.id, 1, 'key-00000003');
  await expect(run(reviewer.id, 2, 'key-00000004')).rejects.toMatchObject({
    code: 'member_revoked',
  });
});
