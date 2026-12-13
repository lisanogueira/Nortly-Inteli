import { FakeClock } from '../../test/fakes/clock';
import { fakeDatabase } from '../../test/fakes/database';
import { FakeOAuthIdentityRepository } from '../../test/fakes/oauth-identity-repository';
import { FakeRefreshTokenRepository } from '../../test/fakes/refresh-token-repository';
import { FakeUserRepository } from '../../test/fakes/user-repository';
import type { UserRecord } from './interfaces/user.repository';
import { OAuthAccounts } from './oauth-accounts';

const ana: UserRecord = {
  id: 'user-ana',
  name: 'Ana',
  email: 'ana@nortly.dev',
  phone: null,
  passwordHash: 'hashed:x',
  provider: 'email',
  role: 'user',
  onboardingCompletedAt: null,
};

const profile = { subject: 'fake-demo', email: 'ana@nortly.dev', name: 'Ana' };

function setup(seed: UserRecord[] = [ana]) {
  const users = new FakeUserRepository(seed);
  const identities = new FakeOAuthIdentityRepository();
  const refreshTokens = new FakeRefreshTokenRepository();
  const clock = new FakeClock(new Date('2026-10-21T12:00:00Z'));
  const accounts = new OAuthAccounts(users, identities, refreshTokens, clock);
  const database = fakeDatabase();
  const findAccount = (provider: 'google' | 'github' = 'google', who = profile) =>
    database.transaction((tx) => accounts.findOrCreate(tx, provider, who));
  return {
    users,
    identities,
    refreshTokens,
    clock,
    findAccount,
    find: async (provider: 'google' | 'github' = 'google', who = profile) =>
      (await findAccount(provider, who)).user,
  };
}

it('reuses the user that owns the identity', async () => {
  const { find, identities, users } = setup();
  identities.identities.push({
    id: 'i1',
    userId: 'user-ana',
    provider: 'google',
    subject: 'fake-demo',
  });
  expect((await find()).id).toBe('user-ana');
  expect(users.users).toHaveLength(1);
  expect(identities.identities).toHaveLength(1);
});

it('links a new identity to the user with the same email', async () => {
  const { find, identities, users } = setup();
  expect((await find('github')).id).toBe('user-ana');
  expect(users.users).toHaveLength(1);
  expect(identities.identities).toEqual([
    expect.objectContaining({ userId: 'user-ana', provider: 'github', subject: 'fake-demo' }),
  ]);
});

it('creates the user and the identity when nothing exists', async () => {
  const { find, identities, users } = setup([]);
  const created = await find('google', { subject: 's1', email: 'nova@mail.com', name: 'nova' });
  expect(users.users).toEqual([
    expect.objectContaining({ email: 'nova@mail.com', name: 'nova', provider: 'google' }),
  ]);
  expect(identities.identities).toEqual([
    expect.objectContaining({ userId: created.id, provider: 'google', subject: 's1' }),
  ]);
});

it('does not link a second identity of the same provider to the same user', async () => {
  const { find, identities } = setup();
  identities.identities.push({
    id: 'i1',
    userId: 'user-ana',
    provider: 'google',
    subject: 'other',
  });
  expect((await find('google')).id).toBe('user-ana');
  expect(identities.identities).toHaveLength(1);
});

it('clears the password and revokes sessions when linking to an e-mail account', async () => {
  const { findAccount, users, refreshTokens, clock } = setup();
  await refreshTokens.create(null, {
    id: 'r1',
    userId: 'user-ana',
    tokenHash: 'h1',
    familyId: 'f1',
    expiresAt: new Date('2027-01-01T00:00:00Z'),
  });
  const account = await findAccount('google');
  expect(account.credentialsRevoked).toBe(true);
  expect(account.user.passwordHash).toBeNull();
  expect(users.users[0]?.passwordHash).toBeNull();
  expect(users.passwordChangedAt.get('user-ana')).toEqual(clock.now());
  expect(refreshTokens.tokens[0]?.revokedAt).toEqual(clock.now());
});

it('keeps the password when the account has none to clear', async () => {
  const { findAccount, refreshTokens } = setup([
    { ...ana, passwordHash: null, provider: 'google' },
  ]);
  const account = await findAccount('github');
  expect(account.credentialsRevoked).toBe(false);
  expect(refreshTokens.tokens).toHaveLength(0);
});

it('keeps the password when the identity was already linked', async () => {
  const { findAccount, users, identities } = setup();
  identities.identities.push({
    id: 'i1',
    userId: 'user-ana',
    provider: 'google',
    subject: 'fake-demo',
  });
  const account = await findAccount('google');
  expect(account.credentialsRevoked).toBe(false);
  expect(users.users[0]?.passwordHash).toBe('hashed:x');
});

it('does not clear the password of a freshly created account', async () => {
  const { findAccount } = setup([]);
  const account = await findAccount('google', { subject: 's1', email: 'nova@mail.com', name: 'n' });
  expect(account.credentialsRevoked).toBe(false);
});
