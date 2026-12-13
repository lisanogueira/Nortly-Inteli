import { communityKit } from '../../../test/community-setup';

it('lists verified mentors only', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  kit.addPerson('carla', 'Carla');
  kit.addPerson('bia', 'Bia');
  await kit.verifyMentor('carla');
  const { mentors } = await kit.listMentors.execute('ana');
  expect(mentors.map((mentor) => mentor.name)).toEqual(['Carla']);
});

it('is empty without verified mentors', async () => {
  const kit = communityKit();
  kit.addPerson('ana', 'Ana');
  await expect(kit.listMentors.execute('ana')).resolves.toEqual({ mentors: [] });
});
