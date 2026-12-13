import { RecordingAccessCache } from '../../../test/fakes/access-cache';
import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase } from '../../../test/fakes/database';
import { FakeOAuthIdentityRepository } from '../../../test/fakes/oauth-identity-repository';
import { FakePlanTierReader } from '../../../test/fakes/plan-tier-reader';
import { FakeRefreshTokenRepository } from '../../../test/fakes/refresh-token-repository';
import { fakeSessionIssuer } from '../../../test/fakes/session';
import { FakeUserRepository } from '../../../test/fakes/user-repository';
import type { UserRecord } from '../interfaces/user.repository';
import { OAuthAccounts } from '../oauth-accounts';
import { OAuthLoginUseCase } from './oauth-login.use-case';

const demo = { subject: 'fake-demo', email: 'ana@nortly.dev', name: 'Ana' };

function profileOf(email: string, subject = `fake:${email}`) {
  return { subject, email, name: email.split('@')[0] ?? email };
}

const ana: UserRecord = {
  id: 'user-ana',
  name: 'Ana',
  email: 'ana@nortly.dev',
  phone: null,
  passwordHash: 'hashed:x',
  provider: 'email',
  role: 'user',
  onboardingCompletedAt: new Date(),
};

function setup(seed: UserRecord[] = [ana]) {
  const users = new FakeUserRepository(seed);
  const identities = new FakeOAuthIdentityRepository();
  const refreshTokens = new FakeRefreshTokenRepository();
  const clock = new FakeClock(new Date('2026-10-21T12:00:00Z'));
  const accessCache = new RecordingAccessCache();
  const useCase = new OAuthLoginUseCase(
    fakeDatabase(),
    new OAuthAccounts(users, identities, refreshTokens, clock),
    new FakePlanTierReader(),
    fakeSessionIssuer(refreshTokens, users),
    accessCache,
  );
  return { useCase, users, identities, refreshTokens, accessCache };
}

it('reuses the user of an existing identity without creating anyone', async () => {
  const { useCase, users, identities } = setup();
  identities.identities.push({
    id: 'i1',
    userId: 'user-ana',
    provider: 'google',
    subject: 'fake-demo',
  });
  const session = await useCase.executeProfile('google', demo);
  expect(session.user.id).toBe('user-ana');
  expect(users.users).toHaveLength(1);
  expect(identities.identities).toHaveLength(1);
});

it('links the identity to the user with the same email', async () => {
  const { useCase, users, identities } = setup();
  const session = await useCase.executeProfile('github', demo);
  expect(session.user.id).toBe('user-ana');
  expect(users.users).toHaveLength(1);
  expect(identities.identities).toEqual([
    expect.objectContaining({ userId: 'user-ana', provider: 'github', subject: 'fake-demo' }),
  ]);
});

it('creates an oauth user when nothing exists', async () => {
  const { useCase, users, identities, refreshTokens } = setup([]);
  const session = await useCase.executeProfile('github', profileOf('nova@mail.com'));
  expect(users.users).toEqual([
    expect.objectContaining({
      email: 'nova@mail.com',
      name: 'nova',
      provider: 'github',
      passwordHash: null,
      onboardingCompletedAt: null,
    }),
  ]);
  expect(session.user).toMatchObject({ email: 'nova@mail.com', onboardingCompleted: false });
  expect(identities.identities).toHaveLength(1);
  expect(refreshTokens.tokens).toHaveLength(1);
});

it('returns the same user on a second sign-in with the same hint', async () => {
  const { useCase, users } = setup([]);
  const first = await useCase.executeProfile('google', profileOf('nova@mail.com'));
  const second = await useCase.executeProfile('google', profileOf('nova@mail.com'));
  expect(second.user.id).toBe(first.user.id);
  expect(users.users).toHaveLength(1);
});

it('does not link a second identity of the same provider to a user', async () => {
  const { useCase, identities } = setup();
  identities.identities.push({
    id: 'i1',
    userId: 'user-ana',
    provider: 'google',
    subject: 'fake:old@mail.com',
  });
  const session = await useCase.executeProfile('google', demo);
  expect(session.user.id).toBe('user-ana');
  expect(identities.identities).toHaveLength(1);
});

it('invalidates the access cache only when linking wiped the password', async () => {
  const { useCase, accessCache } = setup();
  await useCase.executeProfile('google', demo);
  expect(accessCache.events).toEqual(['invalidate:user-ana']);
  await useCase.executeProfile('google', demo);
  expect(accessCache.events).toHaveLength(1);
});
