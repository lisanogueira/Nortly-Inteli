import { accountKit } from '../../../test/account-setup';

const day = 86_400_000;

it('deletes the accounts closed at least thirty days ago and keeps the others', async () => {
  const kit = accountKit();
  const now = kit.clock.now();
  kit.users.closedAt.set('ana', new Date(now.getTime() - 30 * day));
  kit.users.closedAt.set('bia', new Date(now.getTime() - 29 * day));
  await expect(kit.purge.execute(now)).resolves.toBe(1);
  expect(kit.users.users.map((user) => user.id)).toEqual(['bia']);
});

it('does nothing when nobody is due', async () => {
  const kit = accountKit();
  await expect(kit.purge.execute(kit.clock.now())).resolves.toBe(0);
});
