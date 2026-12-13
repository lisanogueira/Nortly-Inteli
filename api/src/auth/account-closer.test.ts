import { fakeDatabase } from '../../test/fakes/database';
import { FakeOAuthIdentityRepository } from '../../test/fakes/oauth-identity-repository';
import { FakeRefreshTokenRepository } from '../../test/fakes/refresh-token-repository';
import { FakeUserRepository } from '../../test/fakes/user-repository';
import { AccountCloser } from './account-closer';

const at = new Date('2026-10-21T15:00:00Z');

async function setup() {
  const users = new FakeUserRepository([
    {
      id: 'u1',
      name: 'Ana',
      email: 'ana@nortly.dev',
      phone: '+5511912345678',
      passwordHash: 'hashed:x',
      provider: 'email',
      role: 'user',
      onboardingCompletedAt: null,
    },
  ]);
  const identities = new FakeOAuthIdentityRepository();
  const tokens = new FakeRefreshTokenRepository();
  await identities.link(null, { id: 'i1', userId: 'u1', provider: 'google', subject: 'g-1' });
  await tokens.create(null, {
    id: 't1',
    userId: 'u1',
    tokenHash: 'h1',
    familyId: 'f1',
    expiresAt: new Date('2026-12-01T00:00:00Z'),
  });
  return { users, identities, tokens, closer: new AccountCloser(users, identities, tokens) };
}

it('frees the email and phone, drops the identities and revokes the sessions', async () => {
  const { users, identities, tokens, closer } = await setup();
  await fakeDatabase().transaction((tx) => closer.close(tx, 'u1', at));
  expect(users.users[0]).toMatchObject({
    email: 'closed-u1@closed.nortly.invalid',
    phone: null,
  });
  expect(users.closedAt.get('u1')).toEqual(at);
  expect(identities.identities).toEqual([]);
  expect(tokens.tokens[0]?.revokedAt).toEqual(at);
});
