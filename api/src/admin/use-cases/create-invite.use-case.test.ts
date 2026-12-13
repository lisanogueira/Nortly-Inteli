import { adminTeamKit, founderActor } from '../../../test/admin-team-setup';
import { staffInvitesKit } from '../../../test/staff-invites-setup';
import { CreateInviteUseCase } from './create-invite.use-case';

function setup() {
  const kit = adminTeamKit();
  const useCase = new CreateInviteUseCase(
    kit.database,
    kit.clock,
    kit.idempotencyLedger,
    kit.auditTrail,
    kit.invites,
  );
  const run = (
    email = 'nova@nortly.dev',
    role: 'founder' | 'reviewer' = 'reviewer',
    key = 'key-00000001',
  ) => useCase.execute({ body: { email, role }, idempotencyKey: key, actor: founderActor });
  return { ...kit, run };
}

it('creates a pending invite with the delivery state and queues one mail', async () => {
  const { run, outboxMessages } = setup();
  await expect(run()).resolves.toMatchObject({
    email: 'nova@nortly.dev',
    role: 'reviewer',
    status: 'pending',
    delivery: 'pending',
  });
  expect(outboxMessages.messages).toHaveLength(1);
});

it('records team.invite_created without the token', async () => {
  const { run, audits, outboxMessages } = setup();
  const invite = await run();
  const token = /token=([A-Za-z0-9_-]+)/.exec(outboxMessages.messages[0]?.text ?? '')?.[1] ?? '';
  expect(token.length).toBeGreaterThan(20);
  expect(audits.events).toHaveLength(1);
  expect(audits.events[0]).toMatchObject({
    action: 'team.invite_created',
    targetType: 'invite',
    targetId: invite.id,
    actorId: founderActor.id,
  });
  expect(JSON.stringify(audits.events)).not.toContain(token);
});

it('replays the same key without queuing a second mail', async () => {
  const { run, outboxMessages } = setup();
  const first = await run();
  await expect(run()).resolves.toEqual(first);
  expect(outboxMessages.messages).toHaveLength(1);
});

it('answers idempotency_conflict for the same key with another payload', async () => {
  const { run } = setup();
  await run();
  await expect(run('outra@nortly.dev')).rejects.toMatchObject({ code: 'idempotency_conflict' });
});

it('answers member_exists and invite_pending', async () => {
  const { run, members, clock } = setup();
  await members.insert(null, {
    id: 'm1',
    email: 'ana@nortly.dev',
    name: 'Ana',
    role: 'founder',
    createdAt: clock.now(),
  });
  await expect(run('Ana@Nortly.dev', 'reviewer', 'key-00000002')).rejects.toMatchObject({
    status: 409,
    code: 'member_exists',
  });
  await run();
  await expect(run('nova@nortly.dev', 'founder', 'key-00000003')).rejects.toMatchObject({
    status: 409,
    code: 'invite_pending',
  });
});

it('blocks production without a delivering mailer', async () => {
  const prod = staffInvitesKit('production');
  prod.mailer.delivers = false;
  const useCase = new CreateInviteUseCase(
    prod.database,
    prod.clock,
    prod.idempotencyLedger,
    prod.auditTrail,
    prod.invites,
  );
  await expect(
    useCase.execute({
      body: { email: 'x@nortly.dev', role: 'reviewer' },
      idempotencyKey: 'key-00000009',
      actor: founderActor,
    }),
  ).rejects.toMatchObject({ status: 503, code: 'mail_unavailable' });
  expect(prod.outboxMessages.messages).toEqual([]);
});
