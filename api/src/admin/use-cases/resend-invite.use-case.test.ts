import { adminTeamKit, founderActor } from '../../../test/admin-team-setup';
import { idleTx } from '../../../test/fakes/database';
import { ResendInviteUseCase } from './resend-invite.use-case';

async function setup() {
  const kit = adminTeamKit();
  const invite = await kit.invites.create(
    idleTx,
    { email: 'nova@nortly.dev', role: 'reviewer', createdBy: 'founder' },
    kit.clock.now(),
  );
  const useCase = new ResendInviteUseCase(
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

it('replaces the token and queues a new mail', async () => {
  const { run, inviteRows, invite, outboxMessages } = await setup();
  const before = inviteRows.invites.get(invite.id)?.tokenHash;
  await expect(run()).resolves.toMatchObject({ id: invite.id, status: 'pending' });
  expect(inviteRows.invites.get(invite.id)?.tokenHash).not.toBe(before);
  expect(outboxMessages.messages).toHaveLength(2);
});

it('records team.invite_resent', async () => {
  const { run, audits, invite } = await setup();
  await run();
  expect(audits.events).toEqual([
    expect.objectContaining({ action: 'team.invite_resent', targetId: invite.id }),
  ]);
});

it('answers 404 for an unknown invite and 409 for a revoked one', async () => {
  const { run, invite, invites, clock } = await setup();
  await expect(run('key-00000002', 'missing')).rejects.toMatchObject({
    status: 404,
    code: 'invite_not_found',
  });
  await invites.revoke(idleTx, invite.id, clock.now());
  await expect(run('key-00000003')).rejects.toMatchObject({
    status: 409,
    code: 'invite_not_pending',
  });
});
