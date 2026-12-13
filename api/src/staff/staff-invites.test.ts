import { idleTx } from '../../test/fakes/database';
import { inviteAdminUrl, staffInvitesKit } from '../../test/staff-invites-setup';
import { hashToken } from '../common/ids';

const hour = 3_600_000;

function tokenIn(text: string): string {
  const match = /token=([A-Za-z0-9_-]+)/.exec(text);
  if (!match?.[1]) throw new Error('no token in the mail');
  return match[1];
}

function setup(nodeEnv: 'test' | 'production' = 'test') {
  const kit = staffInvitesKit(nodeEnv);
  const create = (email = 'Nova@Nortly.dev', role: 'founder' | 'reviewer' = 'reviewer') =>
    kit.invites.create(idleTx, { email, role, createdBy: 'founder' }, kit.clock.now());
  return { ...kit, create };
}

it('creates a pending invite valid for 48 hours with a normalized e-mail', async () => {
  const { create, clock, inviteRows } = setup();
  const invite = await create();
  expect(invite).toMatchObject({
    email: 'nova@nortly.dev',
    role: 'reviewer',
    status: 'pending',
    delivery: 'pending',
    expiresAt: new Date(clock.now().getTime() + 48 * hour),
  });
  expect(inviteRows.invites.get(invite.id)).toMatchObject({ createdBy: 'founder' });
});

it('stores only the hash and sends the link through the outbox in the same call', async () => {
  const { create, inviteRows, outboxMessages } = setup();
  const invite = await create();
  const [message] = outboxMessages.messages;
  expect(outboxMessages.messages).toHaveLength(1);
  expect(message).toMatchObject({ to: 'nova@nortly.dev', status: 'pending' });
  expect(message?.text).toContain(`${inviteAdminUrl}/convite?token=`);
  const token = tokenIn(message?.text ?? '');
  const stored = inviteRows.invites.get(invite.id);
  expect(stored?.tokenHash).toBe(hashToken(token));
  expect(JSON.stringify(stored)).not.toContain(token);
  expect(stored?.mailId).toBe(message?.id);
});

it('reflects the outbox status in the delivery', async () => {
  const { create, invites, outboxMessages, deliverMailOutbox, clock } = setup();
  await create();
  const [pending] = await invites.list(idleTx, clock.now());
  expect(pending?.delivery).toBe('pending');
  await deliverMailOutbox.execute(clock.now());
  const [sent] = await invites.list(idleTx, clock.now());
  expect(sent?.delivery).toBe('sent');
  const [message] = outboxMessages.messages;
  Object.assign(message ?? {}, { status: 'failed' });
  const [failed] = await invites.list(idleTx, clock.now());
  expect(failed?.delivery).toBe('failed');
});

it('answers 409 member_exists when the e-mail already has access', async () => {
  const { create, members, clock } = setup();
  await members.insert(null, {
    id: 'm1',
    email: 'nova@nortly.dev',
    name: 'Nova',
    role: 'reviewer',
    createdAt: clock.now(),
  });
  await expect(create()).rejects.toMatchObject({ status: 409, code: 'member_exists' });
});

it('answers 409 invite_pending, but an expired invite no longer blocks', async () => {
  const { create, clock } = setup();
  await create();
  await expect(create('nova@nortly.dev')).rejects.toMatchObject({
    status: 409,
    code: 'invite_pending',
  });
  clock.advance(48 * hour);
  await expect(create('nova@nortly.dev')).resolves.toMatchObject({ status: 'pending' });
});

it('resend replaces the token: the previous one stops existing and a new mail is queued', async () => {
  const { create, invites, inviteRows, outboxMessages, clock } = setup();
  const invite = await create();
  const oldHash = inviteRows.invites.get(invite.id)?.tokenHash ?? '';
  clock.advance(10 * hour);
  const resent = await invites.resend(idleTx, invite.id, clock.now());
  expect(resent).toMatchObject({
    id: invite.id,
    status: 'pending',
    expiresAt: new Date(clock.now().getTime() + 48 * hour),
  });
  await expect(inviteRows.findByTokenHash(null, oldHash)).resolves.toBeNull();
  const second = outboxMessages.messages[1];
  expect(outboxMessages.messages).toHaveLength(2);
  expect(inviteRows.invites.get(invite.id)?.tokenHash).toBe(hashToken(tokenIn(second?.text ?? '')));
  expect(inviteRows.invites.get(invite.id)?.mailId).toBe(second?.id);
});

it('resends an expired invite and refuses a revoked or accepted one', async () => {
  const { create, invites, inviteRows, clock } = setup();
  const expired = await create('a@nortly.dev');
  clock.advance(49 * hour);
  await expect(invites.resend(idleTx, expired.id, clock.now())).resolves.toMatchObject({
    status: 'pending',
  });
  const revoked = await create('b@nortly.dev');
  await invites.revoke(idleTx, revoked.id, clock.now());
  await expect(invites.resend(idleTx, revoked.id, clock.now())).rejects.toMatchObject({
    status: 409,
    code: 'invite_not_pending',
  });
  const accepted = await create('c@nortly.dev');
  await inviteRows.markAccepted(null, accepted.id, clock.now());
  await expect(invites.resend(idleTx, accepted.id, clock.now())).rejects.toMatchObject({
    status: 409,
    code: 'invite_not_pending',
  });
});

it('revokes a pending invite and answers 404 for an unknown one', async () => {
  const { create, invites, clock } = setup();
  const invite = await create();
  await expect(invites.revoke(idleTx, invite.id, clock.now())).resolves.toMatchObject({
    status: 'revoked',
  });
  await expect(invites.revoke(idleTx, invite.id, clock.now())).rejects.toMatchObject({
    code: 'invite_not_pending',
  });
  await expect(invites.revoke(idleTx, 'missing', clock.now())).rejects.toMatchObject({
    status: 404,
    code: 'invite_not_found',
  });
});

it('lists an invite past its expiry as expired by the server clock', async () => {
  const { create, invites, clock } = setup();
  await create();
  clock.advance(48 * hour);
  const [invite] = await invites.list(idleTx, clock.now());
  expect(invite?.status).toBe('expired');
});

it('blocks creating and resending in production while the mailer does not deliver', async () => {
  const { create, invites, mailer, clock } = setup('production');
  mailer.delivers = false;
  await expect(create()).rejects.toMatchObject({ status: 503, code: 'mail_unavailable' });
  await expect(invites.resend(idleTx, 'any', clock.now())).rejects.toMatchObject({
    code: 'mail_unavailable',
  });
});

it('allows invites in production with a delivering mailer', async () => {
  const { create } = setup('production');
  await expect(create()).resolves.toMatchObject({ status: 'pending' });
});
