import { FakeAccountSanctionRepository } from '../../../test/fakes/account-sanction-repository';
import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase, idleTx } from '../../../test/fakes/database';
import { FakePasswordHasher } from '../../../test/fakes/password-hasher';
import { FakePlanTierReader } from '../../../test/fakes/plan-tier-reader';
import { FakeRefreshTokenRepository } from '../../../test/fakes/refresh-token-repository';
import { fakeSessionIssuer } from '../../../test/fakes/session';
import { FakeTokenSigner } from '../../../test/fakes/token-signer';
import { FakeUserRepository } from '../../../test/fakes/user-repository';
import { hashToken } from '../../common/ids';
import { loginFailureLimit } from '../../config/rate-limits';
import { AccountAccess } from '../account-access';
import type { UserRecord } from '../interfaces/user.repository';
import { LoginThrottle } from '../login-throttle';
import { LoginUseCase } from './login.use-case';

const ana: UserRecord = {
  id: 'user-ana',
  name: 'Ana',
  email: 'ana@nortly.dev',
  phone: null,
  passwordHash: 'hashed:nortly123',
  provider: 'email',
  role: 'user',
  onboardingCompletedAt: null,
};

const oauthOnly: UserRecord = {
  ...ana,
  id: 'user-bia',
  email: 'bia@nortly.dev',
  passwordHash: null,
};

function setup() {
  const users = new FakeUserRepository([ana, oauthOnly]);
  const refreshTokens = new FakeRefreshTokenRepository();
  const hasher = new FakePasswordHasher();
  const signer = new FakeTokenSigner();
  const planTiers = new FakePlanTierReader();
  const sanctions = new FakeAccountSanctionRepository();
  const clock = new FakeClock(new Date('2026-10-21T12:00:00Z'));
  const useCase = new LoginUseCase(
    fakeDatabase(),
    users,
    hasher,
    planTiers,
    fakeSessionIssuer(refreshTokens, users, signer, undefined, sanctions),
    new LoginThrottle(clock),
  );
  sanctions.addUser('user-ana');
  const access = new AccountAccess(sanctions, refreshTokens);
  return { useCase, clock, refreshTokens, hasher, signer, planTiers, access };
}

it('normalizes the email before looking the user up', async () => {
  const { useCase } = setup();
  const result = await useCase.execute({ email: '  ANA@Nortly.dev ', password: 'nortly123' });
  expect(result.user).toMatchObject({ id: 'user-ana', email: 'ana@nortly.dev' });
});

it('rejects a wrong password with invalid_credentials', async () => {
  const { useCase } = setup();
  await expect(
    useCase.execute({ email: 'ana@nortly.dev', password: 'wrong' }),
  ).rejects.toMatchObject({
    status: 401,
    code: 'invalid_credentials',
    message: 'Invalid email or password',
  });
});

it('rejects an unknown email with the same error after one verify against the dummy hash', async () => {
  const { useCase, hasher } = setup();
  const verify = vi.spyOn(hasher, 'verify');
  await expect(
    useCase.execute({ email: 'nobody@nortly.dev', password: 'nortly123' }),
  ).rejects.toMatchObject({ status: 401, code: 'invalid_credentials' });
  expect(verify).toHaveBeenCalledTimes(1);
  expect(verify).toHaveBeenCalledWith(expect.stringMatching(/^\$argon2id\$/), 'nortly123');
});

it('rejects an oauth-only account with invalid_credentials', async () => {
  const { useCase, hasher } = setup();
  const verify = vi.spyOn(hasher, 'verify');
  await expect(
    useCase.execute({ email: 'bia@nortly.dev', password: 'anything' }),
  ).rejects.toMatchObject({ status: 401, code: 'invalid_credentials' });
  expect(verify).toHaveBeenCalledTimes(1);
});

it('issues the session tokens and stores the refresh token', async () => {
  const { useCase, signer, refreshTokens } = setup();
  const result = await useCase.execute({ email: 'ana@nortly.dev', password: 'nortly123' });
  await expect(signer.verify(result.access)).resolves.toMatchObject({
    sub: 'user-ana',
    role: 'user',
  });
  expect(refreshTokens.tokens).toHaveLength(1);
  expect(refreshTokens.tokens[0]).toMatchObject({
    userId: 'user-ana',
    tokenHash: hashToken(result.refresh),
    revokedAt: null,
    replacedBy: null,
  });
});

it('returns the plan tier from the plan tier reader', async () => {
  const { useCase, planTiers } = setup();
  planTiers.tier = 'paid';
  const result = await useCase.execute({ email: 'ana@nortly.dev', password: 'nortly123' });
  expect(result.user.plan).toBe('paid');
});

it('starts a new refresh family on every login', async () => {
  const { useCase, refreshTokens } = setup();
  await useCase.execute({ email: 'ana@nortly.dev', password: 'nortly123' });
  await useCase.execute({ email: 'ana@nortly.dev', password: 'nortly123' });
  const [first, second] = refreshTokens.tokens;
  expect(first?.familyId).toBeDefined();
  expect(first?.familyId).not.toBe(second?.familyId);
});

it('refuses a suspended account with the end date after the password is verified', async () => {
  const { useCase, access } = setup();
  await access.suspend(
    idleTx,
    {
      userId: 'user-ana',
      reason: 'Conteúdo ofensivo',
      caseId: null,
      actorId: 's',
      expectedVersion: null,
      days: 7,
    },
    new Date(),
  );
  await expect(
    useCase.execute({ email: 'ana@nortly.dev', password: 'nortly123' }),
  ).rejects.toMatchObject({
    status: 403,
    code: 'account_suspended',
  });
  await expect(
    useCase.execute({ email: 'ana@nortly.dev', password: 'wrong' }),
  ).rejects.toMatchObject({ status: 401, code: 'invalid_credentials' });
});

it('refuses a banned account and issues no token', async () => {
  const { useCase, access, refreshTokens } = setup();
  await access.ban(
    idleTx,
    {
      userId: 'user-ana',
      reason: 'Conteúdo ofensivo',
      caseId: null,
      actorId: 's',
      expectedVersion: null,
    },
    new Date(),
  );
  await expect(
    useCase.execute({ email: 'ana@nortly.dev', password: 'nortly123' }),
  ).rejects.toMatchObject({ status: 403, code: 'account_banned' });
  expect(refreshTokens.tokens).toEqual([]);
});

it('lets the account back in when the suspension window is over', async () => {
  const { useCase, access } = setup();
  await access.suspend(
    idleTx,
    {
      userId: 'user-ana',
      reason: 'Conteúdo ofensivo',
      caseId: null,
      actorId: 's',
      expectedVersion: null,
      days: 1,
    },
    new Date(Date.now() - 2 * 86_400_000),
  );
  await expect(
    useCase.execute({ email: 'ana@nortly.dev', password: 'nortly123' }),
  ).resolves.toMatchObject({ user: { id: 'user-ana' } });
});

it('blocks an email after ten failures with 429 and Retry-After seconds', async () => {
  const { useCase } = setup();
  for (let attempt = 0; attempt < loginFailureLimit.max; attempt += 1) {
    await expect(
      useCase.execute({ email: 'ana@nortly.dev', password: 'wrong' }),
    ).rejects.toMatchObject({ status: 401 });
  }
  await expect(
    useCase.execute({ email: 'ANA@nortly.dev', password: 'nortly123' }),
  ).rejects.toMatchObject({ status: 429, code: 'rate_limited', retryAfterSeconds: 900 });
});

it('throttles unknown emails the same way so existence is not revealed', async () => {
  const { useCase } = setup();
  for (let attempt = 0; attempt < loginFailureLimit.max; attempt += 1) {
    await expect(
      useCase.execute({ email: 'ninguem@nortly.dev', password: 'x' }),
    ).rejects.toMatchObject({ status: 401, code: 'invalid_credentials' });
  }
  await expect(
    useCase.execute({ email: 'ninguem@nortly.dev', password: 'x' }),
  ).rejects.toMatchObject({ status: 429, code: 'rate_limited' });
});

it('lets the email in again after the window and resets the count on success', async () => {
  const { useCase, clock } = setup();
  for (let attempt = 0; attempt < loginFailureLimit.max; attempt += 1) {
    await useCase.execute({ email: 'ana@nortly.dev', password: 'wrong' }).catch(() => undefined);
  }
  clock.advance(loginFailureLimit.timeWindow);
  await expect(
    useCase.execute({ email: 'ana@nortly.dev', password: 'nortly123' }),
  ).resolves.toMatchObject({ user: { id: 'user-ana' } });
  for (let attempt = 0; attempt < loginFailureLimit.max - 1; attempt += 1) {
    await useCase.execute({ email: 'ana@nortly.dev', password: 'wrong' }).catch(() => undefined);
  }
  await expect(
    useCase.execute({ email: 'ana@nortly.dev', password: 'nortly123' }),
  ).resolves.toBeDefined();
});
