import { accountAccessKit } from '../../test/account-access-setup';

function command(overrides: Record<string, unknown> = {}) {
  return {
    userId: 'ana',
    reason: 'Conteúdo ofensivo',
    caseId: null,
    actorId: 'staff-1',
    expectedVersion: null,
    ...overrides,
  };
}

async function withToken(kit: ReturnType<typeof accountAccessKit>, id: string, family: string) {
  await kit.tokens.create(null, {
    id,
    userId: 'ana',
    tokenHash: `hash-${id}`,
    familyId: family,
    expiresAt: new Date('2026-12-01T00:00:00Z'),
  });
}

it('suspends for the given days and expires by the clock without a routine', async () => {
  const kit = accountAccessKit();
  const at = kit.clock.now();
  await kit.access.suspend(kit.tx, { ...command(), days: 7 }, at);
  await expect(kit.access.state(kit.tx, 'ana', at)).resolves.toEqual({
    status: 'suspended',
    until: new Date('2026-11-02T15:00:00Z'),
  });
  const later = new Date('2026-11-02T15:00:00Z');
  await expect(kit.access.state(kit.tx, 'ana', later)).resolves.toEqual({ status: 'open' });
});

it('does not lift a ban with lift', async () => {
  const kit = accountAccessKit();
  await kit.access.ban(kit.tx, command(), kit.clock.now());
  await expect(
    kit.access.lift(
      kit.tx,
      { userId: 'ana', actorId: 'staff-1', expectedVersion: null },
      kit.clock.now(),
    ),
  ).rejects.toMatchObject({ status: 409, code: 'not_suspended' });
  await expect(kit.access.state(kit.tx, 'ana', kit.clock.now())).resolves.toEqual({
    status: 'banned',
  });
});

it('lifts an active suspension and bumps the version', async () => {
  const kit = accountAccessKit();
  const at = kit.clock.now();
  await kit.access.suspend(kit.tx, { ...command(), days: 3 }, at);
  const outcome = await kit.access.lift(
    kit.tx,
    { userId: 'ana', actorId: 'staff-2', expectedVersion: null },
    at,
  );
  expect(outcome.sanction).toMatchObject({ liftedAt: at, liftedBy: 'staff-2' });
  expect(outcome.version).toBe(3);
  await expect(kit.access.state(kit.tx, 'ana', at)).resolves.toEqual({ status: 'open' });
});

it('revokes every refresh family when suspending or banning', async () => {
  const kit = accountAccessKit();
  await withToken(kit, 't1', 'f1');
  await withToken(kit, 't2', 'f2');
  await kit.access.suspend(kit.tx, { ...command(), days: 1 }, kit.clock.now());
  expect(kit.tokens.tokens.map((token) => token.revokedAt)).toEqual([
    kit.clock.now(),
    kit.clock.now(),
  ]);
  await withToken(kit, 't3', 'f3');
  await kit.access.ban(kit.tx, command(), kit.clock.now());
  expect(kit.tokens.tokens[2]?.revokedAt).not.toBeNull();
});

it('replaces an active suspension by a ban and keeps the history', async () => {
  const kit = accountAccessKit();
  const at = kit.clock.now();
  const suspension = await kit.access.suspend(kit.tx, { ...command(), days: 7 }, at);
  await kit.access.ban(kit.tx, command({ actorId: 'staff-2' }), at);
  const history = await kit.access.history(kit.tx, 'ana');
  expect(history).toHaveLength(2);
  expect(history.find((row) => row.id === suspension.sanction.id)).toMatchObject({
    liftedBy: 'staff-2',
  });
  await expect(
    kit.access.liftSanction(kit.tx, suspension.sanction.id, 'staff-1', at),
  ).resolves.toBe(false);
});

it('refuses to ban twice and to suspend a banned account', async () => {
  const kit = accountAccessKit();
  const at = kit.clock.now();
  await kit.access.ban(kit.tx, command(), at);
  await expect(kit.access.ban(kit.tx, command(), at)).rejects.toMatchObject({
    code: 'already_banned',
  });
  await expect(kit.access.suspend(kit.tx, { ...command(), days: 2 }, at)).rejects.toMatchObject({
    code: 'already_banned',
  });
});

it('refuses to sanction a closed or unknown account', async () => {
  const kit = accountAccessKit();
  kit.sanctions.addUser('gone', { closedAt: new Date('2026-10-01T00:00:00Z') });
  await expect(
    kit.access.ban(kit.tx, command({ userId: 'gone' }), kit.clock.now()),
  ).rejects.toMatchObject({ code: 'account_closed' });
  await expect(
    kit.access.ban(kit.tx, command({ userId: 'nobody' }), kit.clock.now()),
  ).rejects.toMatchObject({ status: 404, code: 'user_not_found' });
  await expect(kit.access.state(kit.tx, 'gone', kit.clock.now())).resolves.toEqual({
    status: 'closed',
  });
});

it('rejects a stale admin version with the current one', async () => {
  const kit = accountAccessKit();
  await expect(
    kit.access.suspend(kit.tx, { ...command({ expectedVersion: 4 }), days: 2 }, kit.clock.now()),
  ).rejects.toMatchObject({
    status: 409,
    code: 'stale_version',
    details: { currentVersion: 1, status: 'open' },
  });
  await kit.access.suspend(
    kit.tx,
    { ...command({ expectedVersion: 1 }), days: 2 },
    kit.clock.now(),
  );
  expect(kit.sanctions.facts.get('ana')?.adminVersion).toBe(2);
});

it('lifts a suspension by id only while it is still active', async () => {
  const kit = accountAccessKit();
  const at = kit.clock.now();
  const { sanction } = await kit.access.suspend(kit.tx, { ...command(), days: 1 }, at);
  await expect(kit.access.liftSanction(kit.tx, sanction.id, 'staff-1', at)).resolves.toBe(true);
  await expect(kit.access.liftSanction(kit.tx, sanction.id, 'staff-1', at)).resolves.toBe(false);
  await expect(kit.access.liftSanction(kit.tx, 'missing', 'staff-1', at)).resolves.toBe(false);
});

it('reserves the closing with the version check and refuses a closed account', async () => {
  const kit = accountAccessKit();
  const at = kit.clock.now();
  await expect(
    kit.access.beginClosure(kit.tx, { userId: 'ana', expectedVersion: 3 }, at),
  ).rejects.toMatchObject({ status: 409, code: 'stale_version' });
  await expect(
    kit.access.beginClosure(kit.tx, { userId: 'ana', expectedVersion: 1 }, at),
  ).resolves.toBe(2);
  kit.sanctions.addUser('gone', { closedAt: at });
  await expect(
    kit.access.beginClosure(kit.tx, { userId: 'gone', expectedVersion: null }, at),
  ).rejects.toMatchObject({ code: 'account_closed' });
  await expect(
    kit.access.beginClosure(kit.tx, { userId: 'nobody', expectedVersion: null }, at),
  ).rejects.toMatchObject({ status: 404, code: 'user_not_found' });
});
