import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase } from '../../../test/fakes/database';
import { FakeRefreshTokenRepository } from '../../../test/fakes/refresh-token-repository';
import { hashToken } from '../../common/ids';
import { LogoutUseCase } from './logout.use-case';

const now = new Date('2026-10-21T12:00:00.000Z');

async function setup() {
  const clock = new FakeClock(now);
  const refreshTokens = new FakeRefreshTokenRepository();
  for (const [id, raw, familyId] of [
    ['t1', 'old', 'family-1'],
    ['t2', 'current', 'family-1'],
    ['t3', 'elsewhere', 'family-2'],
  ] as const) {
    await refreshTokens.create(null, {
      id,
      userId: 'user-1',
      tokenHash: hashToken(raw),
      familyId,
      expiresAt: new Date(Date.now() + 86_400_000),
    });
  }
  return { refreshTokens, useCase: new LogoutUseCase(fakeDatabase(), refreshTokens, clock) };
}

it('revokes the family of a known refresh token', async () => {
  const { useCase, refreshTokens } = await setup();
  await useCase.execute('current');
  const revoked = refreshTokens.tokens.map((token) => [token.id, token.revokedAt !== null]);
  expect(revoked).toEqual([
    ['t1', true],
    ['t2', true],
    ['t3', false],
  ]);
});

it('stamps the revocation with the clock time', async () => {
  const { useCase, refreshTokens } = await setup();
  await useCase.execute('current');
  expect(refreshTokens.tokens[1]?.revokedAt).toEqual(now);
});

it('does nothing without a refresh token', async () => {
  const { useCase, refreshTokens } = await setup();
  await expect(useCase.execute(undefined)).resolves.toBeUndefined();
  expect(refreshTokens.tokens.every((token) => token.revokedAt === null)).toBe(true);
});

it('ignores an unknown refresh token', async () => {
  const { useCase, refreshTokens } = await setup();
  await expect(useCase.execute('unknown')).resolves.toBeUndefined();
  expect(refreshTokens.tokens.every((token) => token.revokedAt === null)).toBe(true);
});
