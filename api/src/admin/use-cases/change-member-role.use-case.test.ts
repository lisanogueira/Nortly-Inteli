import { founderActor } from '../../../test/admin-team-setup';
import { staffDirectoryKit } from '../../../test/staff-directory-setup';
import { ChangeMemberRoleUseCase } from './change-member-role.use-case';

async function setup() {
  const kit = staffDirectoryKit();
  const actor = await kit.addMember('founder');
  const reviewer = await kit.addMember('reviewer');
  const useCase = new ChangeMemberRoleUseCase(
    kit.database,
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.directory,
  );
  const run = (memberId: string, role: 'founder' | 'reviewer', version = 1, key = 'key-00000001') =>
    useCase.execute({
      memberId,
      body: { role, version },
      idempotencyKey: key,
      actor: { ...founderActor, id: actor.id },
    });
  return { ...kit, actor, reviewer, run };
}

it('promotes a reviewer and answers the member view with the new version', async () => {
  const { run, reviewer } = await setup();
  await expect(run(reviewer.id, 'founder')).resolves.toMatchObject({
    id: reviewer.id,
    role: 'founder',
    status: 'active',
    version: 2,
  });
});

it('records team.member_role_changed with both roles', async () => {
  const { run, reviewer, audits, actor } = await setup();
  await run(reviewer.id, 'founder');
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'team.member_role_changed',
      targetType: 'staff_member',
      targetId: reviewer.id,
      actorId: actor.id,
      before: { role: 'reviewer', version: 1 },
      after: { role: 'founder', version: 2 },
    }),
  ]);
});

it('refuses changing yourself, an unknown member and a stale version', async () => {
  const { run, actor, reviewer } = await setup();
  await expect(run(actor.id, 'reviewer')).rejects.toMatchObject({
    status: 422,
    code: 'self_change',
  });
  await expect(run('missing', 'founder', 1, 'key-00000002')).rejects.toMatchObject({
    status: 404,
  });
  await expect(run(reviewer.id, 'founder', 5, 'key-00000003')).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
  });
});

it('replays the same key', async () => {
  const { run, reviewer, audits } = await setup();
  const first = await run(reviewer.id, 'founder');
  await expect(run(reviewer.id, 'founder')).resolves.toEqual(first);
  expect(audits.events).toHaveLength(1);
});
