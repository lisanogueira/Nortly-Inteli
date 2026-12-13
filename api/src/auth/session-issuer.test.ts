import { FakeClock } from '../../test/fakes/clock';
import { fakeDatabase } from '../../test/fakes/database';
import { FakeRefreshTokenRepository } from '../../test/fakes/refresh-token-repository';
import { fakeAuthEnv, fakeSessionIssuer } from '../../test/fakes/session';
import { FakeTokenSigner } from '../../test/fakes/token-signer';
import { FakeUserRepository } from '../../test/fakes/user-repository';

const now = new Date('2026-10-21T12:00:00.000Z');

const account = {
  id: 'user-1',
  name: 'Ana',
  email: 'ana@nortly.dev',
  phone: null,
  passwordHash: null,
  provider: 'email' as const,
  role: 'user' as const,
  onboardingCompletedAt: null,
};

it('derives the refresh expiry and the access issue time from the clock', async () => {
  const refreshTokens = new FakeRefreshTokenRepository();
  const signer = new FakeTokenSigner();
  const users = new FakeUserRepository([account]);
  const issuer = fakeSessionIssuer(refreshTokens, users, signer, new FakeClock(now));

  await fakeDatabase().transaction((tx) => issuer.issue(tx, { id: 'user-1', role: 'user' }));

  expect(refreshTokens.tokens[0]?.expiresAt).toEqual(
    new Date(now.getTime() + fakeAuthEnv.REFRESH_TOKEN_TTL_DAYS * 86_400_000),
  );
  expect(signer.lastIssuedAt).toEqual(now);
});

it('refuses to issue a session for a closed account', async () => {
  const refreshTokens = new FakeRefreshTokenRepository();
  const users = new FakeUserRepository([account]);
  users.closedAt.set('user-1', now);
  const issuer = fakeSessionIssuer(refreshTokens, users);

  await expect(
    fakeDatabase().transaction((tx) => issuer.issue(tx, { id: 'user-1', role: 'user' })),
  ).rejects.toMatchObject({ status: 401, code: 'unauthenticated' });
  expect(refreshTokens.tokens).toHaveLength(0);
});
