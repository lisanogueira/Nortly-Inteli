import { adminTeamKit, founderActor } from '../../../test/admin-team-setup';
import { idleTx } from '../../../test/fakes/database';
import { RevokeInviteUseCase } from './revoke-invite.use-case';

async function setup() {
  const kit = adminTeamKit();
  const invite = await kit.invites.create(
    idleTx,
    { email: 'nova@nortly.dev', role: 'reviewer', createdBy: 'founder' },
    kit.clock.now(),
  );
  const useCase = new RevokeInviteUseCase(
    kit.database,
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.invites,
  );
  const run = (key = 'key-00000001', inviteId = invite.id) =>
    useCase.execute({ inviteId, idempotencyKey: key, actor: founderActor });
  return { ...kit, invite, run };
}

it('revokes a pending invite and records team.invite_revoked', async () => {
  const { run, audits, invite } = await setup();
  await expect(run()).resolves.toMatchObject({ id: invite.id, status: 'revoked' });
  expect(audits.events).toEqual([
    expect.objectContaining({
      action: 'team.invite_revoked',
      targetId: invite.id,
      after: { status: 'revoked' },
    }),
  ]);
});

it('replays the same key', async () => {
  const { run } = await setup();
  const first = await run();
  await expect(run()).resolves.toEqual(first);
});

it('answers 409 for an invite already revoked and 404 for an unknown one', async () => {
  const { run } = await setup();
  await run();
  await expect(run('key-00000002')).rejects.toMatchObject({ code: 'invite_not_pending' });
  await expect(run('key-00000003', 'missing')).rejects.toMatchObject({
    status: 404,
    code: 'invite_not_found',
  });
});
