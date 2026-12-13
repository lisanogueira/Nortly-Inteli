import { communityKit } from '../../../test/community-setup';

it('blocks a person once', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('bia', 'Bia');
  await kit.blockPerson.execute('ana', { userId: 'bia' });
  await kit.blockPerson.execute('ana', { userId: 'bia' });
  expect(kit.blocks.blocks).toHaveLength(1);
});

it('refuses to block yourself', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  await expect(kit.blockPerson.execute('ana', { userId: 'ana' })).rejects.toMatchObject({
    code: 'invalid_block',
  });
});

it('answers not found for a missing or closed person', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  await expect(kit.blockPerson.execute('ana', { userId: 'ghost' })).rejects.toMatchObject({
    code: 'person_not_found',
  });
});
