import { profileKit } from '../../../test/profile-setup';
import { trailKit } from '../../../test/trail-setup';
import { UpdateAboutUseCase } from './update-about.use-case';

async function setup(enroll = true) {
  const profile = profileKit();
  const trail = trailKit();
  if (enroll)
    await trail.database.transaction((tx) =>
      trail.trails.enroll(tx, 'u1', 'eixo-prova', trail.clock.now()),
    );
  return {
    ...profile,
    useCase: new UpdateAboutUseCase(trail.database, trail.trails, profile.profileRepository),
  };
}

it('stores the trimmed job title', async () => {
  const { useCase, profileRepository } = await setup();
  await useCase.execute('u1', { situation: 'studying', jobTitle: '  Analista  ' });
  expect(profileRepository.records.get('u1')).toMatchObject({
    situation: 'studying',
    jobTitle: 'Analista',
  });
});

it('requires onboarding', async () => {
  const { useCase } = await setup(false);
  await expect(
    useCase.execute('u1', { situation: 'studying', jobTitle: 'x' }),
  ).rejects.toMatchObject({ code: 'onboarding_required' });
});
