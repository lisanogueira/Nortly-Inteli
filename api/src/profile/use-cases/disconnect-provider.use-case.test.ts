import { fakeDatabase } from '../../../test/fakes/database';
import { profileKit } from '../../../test/profile-setup';
import { DisconnectProviderUseCase } from './disconnect-provider.use-case';

it('clears the handle and turns the display flag off', async () => {
  const { profileRepository } = profileKit();
  await profileRepository.saveConnection(null, 'u1', 'github', '@ana');
  const useCase = new DisconnectProviderUseCase(fakeDatabase(), profileRepository);
  await expect(useCase.execute('u1', 'github')).resolves.toEqual({ linkedin: null, github: null });
  const record = await profileRepository.find(null, 'u1');
  expect(record.privacy.showGithub).toBe(false);
});

it('rejects an unknown provider', async () => {
  const { profileRepository } = profileKit();
  const useCase = new DisconnectProviderUseCase(fakeDatabase(), profileRepository);
  await expect(useCase.execute('u1', 'twitter')).rejects.toMatchObject({ code: 'not_found' });
});
