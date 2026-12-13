import { fakeDatabase } from '../../../test/fakes/database';
import { FakeUserRepository } from '../../../test/fakes/user-repository';
import { profileKit } from '../../../test/profile-setup';
import { ConnectProviderUseCase } from './connect-provider.use-case';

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

function setup() {
  const { profiles } = profileKit();
  return new ConnectProviderUseCase(fakeDatabase(), new FakeUserRepository([julia]), profiles);
}

it('connects a known provider', async () => {
  await expect(setup().execute('u1', 'linkedin', undefined)).resolves.toEqual({
    linkedin: 'linkedin.com/in/julia-prado',
    github: null,
  });
});

it('rejects an unknown provider', async () => {
  await expect(setup().execute('u1', 'twitter', undefined)).rejects.toMatchObject({
    code: 'not_found',
  });
});

it('stores the normalized typed github handle', async () => {
  await expect(
    setup().execute('u1', 'github', { handle: 'https://github.com/Octo-Cat/' }),
  ).resolves.toEqual({ linkedin: null, github: '@Octo-Cat' });
});

it('rejects an invalid github handle with 422 invalid_body', async () => {
  await expect(setup().execute('u1', 'github', { handle: 'not valid!' })).rejects.toMatchObject({
    status: 422,
    code: 'invalid_body',
  });
});

it('rejects a missing github body with 422 invalid_body', async () => {
  await expect(setup().execute('u1', 'github', undefined)).rejects.toMatchObject({
    status: 422,
    code: 'invalid_body',
  });
});
