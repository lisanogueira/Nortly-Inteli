import { fakeDatabase } from '../../../test/fakes/database';
import { profileKit } from '../../../test/profile-setup';
import { UpdatePrivacyUseCase } from './update-privacy.use-case';

it('merges the patch over the stored flags', async () => {
  const { profileRepository } = profileKit();
  const useCase = new UpdatePrivacyUseCase(fakeDatabase(), profileRepository);
  const first = await useCase.execute('u1', { showRanking: false });
  expect(first).toMatchObject({ showRanking: false, showAvatar: true });
  const second = await useCase.execute('u1', { showAvatar: false });
  expect(second).toMatchObject({ showRanking: false, showAvatar: false });
});
