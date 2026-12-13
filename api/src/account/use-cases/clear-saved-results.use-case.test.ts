import { accountKit } from '../../../test/account-setup';

it('clears one kind of saved result', async () => {
  const kit = accountKit();
  kit.savedResults.stored.resume = 3;
  kit.savedResults.stored.interview = 1;
  const account = await kit.clearSavedResults.execute('ana', 'resume');
  expect(account.savedResults).toEqual({ resume: 0, interview: 1 });
});

it('answers not found for an unknown kind', async () => {
  const kit = accountKit();
  await expect(kit.clearSavedResults.execute('ana', 'photos')).rejects.toMatchObject({
    code: 'not_found',
  });
});
