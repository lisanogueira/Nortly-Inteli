import { accountKit } from '../../../test/account-setup';

it('requests a reset for an account with a password', async () => {
  const kit = accountKit();
  await expect(kit.sendPasswordReset.execute('ana')).resolves.toEqual({ ok: true });
  expect(kit.reset.requested).toEqual(['ana@nortly.dev']);
});

it('refuses accounts that never had a password', async () => {
  const kit = accountKit();
  await expect(kit.sendPasswordReset.execute('bia')).rejects.toMatchObject({
    status: 409,
    code: 'no_password',
  });
  expect(kit.reset.requested).toEqual([]);
});
