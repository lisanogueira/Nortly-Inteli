import { accountKit } from '../../../test/account-setup';

it('removes the block and returns the updated account', async () => {
  const kit = accountKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  await kit.blockPerson.execute('ana', { userId: 'bia' });
  const account = await kit.unblockPerson.execute('ana', 'bia');
  expect(account.blocked).toEqual([]);
});

it('answers not found when the person was not blocked', async () => {
  const kit = accountKit();
  await expect(kit.unblockPerson.execute('ana', 'bia')).rejects.toMatchObject({
    code: 'not_found',
  });
});
