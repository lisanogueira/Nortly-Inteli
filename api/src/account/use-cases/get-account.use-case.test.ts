import { accountKit } from '../../../test/account-setup';

it('describes the account with blocked people and saved results', async () => {
  const kit = accountKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  kit.savedResults.stored.resume = 2;
  await kit.blockPerson.execute('ana', { userId: 'bia' });
  const when = new Date('2026-09-01T10:00:00Z');
  kit.users.passwordChangedAt.set('ana', when);
  await expect(kit.getAccount.execute('ana')).resolves.toEqual({
    name: 'Ana',
    email: 'ana@nortly.dev',
    phone: '+5511912345678',
    provider: 'email',
    passwordChangedAt: '2026-09-01T10:00:00.000Z',
    blocked: [{ id: 'bia', name: 'Bia' }],
    savedResults: { resume: 2, interview: 0 },
  });
});

it('has no password date for an oauth account', async () => {
  const kit = accountKit();
  await expect(kit.getAccount.execute('bia')).resolves.toMatchObject({
    provider: 'google',
    phone: null,
    passwordChangedAt: null,
    blocked: [],
  });
});

it('answers unauthorized for an unknown user', async () => {
  const kit = accountKit();
  await expect(kit.getAccount.execute('ghost')).rejects.toMatchObject({ status: 401 });
});
