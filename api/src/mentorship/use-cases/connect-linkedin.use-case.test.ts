import { FakeUserRepository } from '../../../test/fakes/user-repository';
import { mentorshipKit } from '../../../test/mentorship-setup';
import { ConnectLinkedinUseCase } from './connect-linkedin.use-case';

const julia = {
  id: 'u1',
  name: 'Júlia Prado',
  email: 'julia@nortly.dev',
  phone: null,
  passwordHash: null,
  provider: 'email' as const,
  role: 'user' as const,
  onboardingCompletedAt: null,
};

it('connects linkedin and returns the mentorship state', async () => {
  const { database, profiles, states } = mentorshipKit();
  const useCase = new ConnectLinkedinUseCase(
    database,
    new FakeUserRepository([julia]),
    profiles,
    states,
  );
  await expect(useCase.execute('u1')).resolves.toMatchObject({
    status: 'none',
    linkedinUrl: 'linkedin.com/in/julia-prado',
  });
});
