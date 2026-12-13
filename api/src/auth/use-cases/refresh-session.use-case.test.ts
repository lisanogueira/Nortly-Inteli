import { FakeAccountSanctionRepository } from '../../../test/fakes/account-sanction-repository';
import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase, idleTx } from '../../../test/fakes/database';
import { FakeRefreshTokenRepository } from '../../../test/fakes/refresh-token-repository';
import { fakeSessionIssuer } from '../../../test/fakes/session';
import { FakeTokenSigner } from '../../../test/fakes/token-signer';
import { FakeUserRepository } from '../../../test/fakes/user-repository';
import { hashToken } from '../../common/ids';
import { AccountAccess } from '../account-access';
import { RefreshSessionUseCase } from './refresh-session.use-case';

const day = 86_400_000;

function setup() {
  const users = new FakeUserRepository([
    {
      id: 'user-1',
      name: 'Ana Souza',
      email: 'ana@nortly.dev',
      phone: null,
      passwordHash: 'hashed:x',
      provider: 'email',
      role: 'admin',
      onboardingCompletedAt: null,
    },
  ]);
  const refreshTokens = new FakeRefreshTokenRepository();
  const signer = new FakeTokenSigner();
  const clock = new FakeClock();
  const sanctions = new FakeAccountSanctionRepository();
  const useCase = new RefreshSessionUseCase(
    fakeDatabase(),
    users,
    refreshTokens,
    fakeSessionIssuer(refreshTokens, users, signer, clock, sanctions),
    clock,
  );
  sanctions.addUser('user-1');
  const access = new AccountAccess(sanctions, refreshTokens);
  return { useCase, refreshTokens, signer, clock, users, access };
}

async function storeToken(
  refreshTokens: FakeRefreshTokenRepository,
  raw: string,
  overrides: { expiresAt?: Date; familyId?: string; id?: string } = {},
): Promise<void> {
  await refreshTokens.create(null, {
    id: overrides.id ?? 'token-1',
    userId: 'user-1',
    tokenHash: hashToken(raw),
    familyId: overrides.familyId ?? 'family-1',
    expiresAt: overrides.expiresAt ?? new Date(Date.now() + day),
  });
}

it('fails with refresh_token_missing without a cookie', async () => {
  const { useCase } = setup();
  await expect(useCase.execute(undefined)).rejects.toMatchObject({
    status: 401,
    code: 'refresh_token_missing',
  });
});

it('fails with refresh_token_invalid for an unknown token', async () => {
  const { useCase } = setup();
  await expect(useCase.execute('unknown')).rejects.toMatchObject({
    status: 401,
    code: 'refresh_token_invalid',
  });
});

it('rotates a valid token inside the same family', async () => {
  const { useCase, refreshTokens, signer, clock } = setup();
  await storeToken(refreshTokens, 'raw-1');

  const result = await useCase.execute('raw-1');

  const [old, next] = refreshTokens.tokens;
  expect(next).toMatchObject({
    familyId: 'family-1',
    tokenHash: hashToken(result.refresh),
    replacedBy: null,
    revokedAt: null,
  });
  expect(old?.replacedBy).toBe(next?.id);
  expect(old?.rotatedAt).toEqual(clock.now());
  expect(next?.expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * day);
  await expect(signer.verify(result.access)).resolves.toMatchObject({
    sub: 'user-1',
    role: 'admin',
  });
});

it('issues a sibling token when a rotated token is presented again inside the reuse window', async () => {
  const { useCase, refreshTokens, signer, clock } = setup();
  await storeToken(refreshTokens, 'raw-1');
  const rotated = await useCase.execute('raw-1');
  const [original, winner] = refreshTokens.tokens;
  const rotatedAt = original?.rotatedAt;
  clock.advance(29_999);

  const sibling = await useCase.execute('raw-1');

  expect(sibling.refresh).not.toBe(rotated.refresh);
  expect(refreshTokens.tokens).toHaveLength(3);
  expect(refreshTokens.tokens.every((token) => token.revokedAt === null)).toBe(true);
  expect(refreshTokens.tokens[2]).toMatchObject({
    familyId: 'family-1',
    tokenHash: hashToken(sibling.refresh),
    replacedBy: null,
  });
  expect(original?.replacedBy).toBe(winner?.id);
  expect(original?.rotatedAt).toBe(rotatedAt);
  await expect(signer.verify(sibling.access)).resolves.toMatchObject({ sub: 'user-1' });
  const fromWinner = await useCase.execute(rotated.refresh);
  expect(fromWinner.refresh).not.toBe(rotated.refresh);
});

it('anchors the reuse window at the first rotation', async () => {
  const { useCase, refreshTokens, clock } = setup();
  await storeToken(refreshTokens, 'raw-1');
  await useCase.execute('raw-1');
  clock.advance(20_000);
  await useCase.execute('raw-1');
  clock.advance(15_000);

  await expect(useCase.execute('raw-1')).rejects.toMatchObject({
    code: 'refresh_token_reused',
  });
  expect(refreshTokens.tokens.every((token) => token.revokedAt !== null)).toBe(true);
});

it('revokes the whole family when a rotated token is replayed after the reuse window', async () => {
  const { useCase, refreshTokens, clock } = setup();
  await storeToken(refreshTokens, 'raw-1');
  await storeToken(refreshTokens, 'other', { id: 'token-x', familyId: 'family-2' });
  const rotated = await useCase.execute('raw-1');
  clock.advance(30_000);

  await expect(useCase.execute('raw-1')).rejects.toMatchObject({
    status: 401,
    code: 'refresh_token_reused',
  });

  const family = refreshTokens.tokens.filter((token) => token.familyId === 'family-1');
  expect(family).toHaveLength(2);
  expect(family.every((token) => token.revokedAt !== null)).toBe(true);
  expect(refreshTokens.tokens.find((token) => token.id === 'token-x')?.revokedAt).toBeNull();
  await expect(useCase.execute(rotated.refresh)).rejects.toMatchObject({
    code: 'refresh_token_reused',
  });
});

it('treats a revoked token as reuse', async () => {
  const { useCase, refreshTokens } = setup();
  await storeToken(refreshTokens, 'raw-1');
  await refreshTokens.revokeFamily(null, 'family-1', new Date());
  await expect(useCase.execute('raw-1')).rejects.toMatchObject({ code: 'refresh_token_reused' });
});

it('never accepts a revoked token, even inside the reuse window', async () => {
  const { useCase, refreshTokens, clock } = setup();
  await storeToken(refreshTokens, 'raw-1');
  await useCase.execute('raw-1');
  await refreshTokens.revoke(null, 'token-1', new Date());
  clock.advance(1_000);

  await expect(useCase.execute('raw-1')).rejects.toMatchObject({
    status: 401,
    code: 'refresh_token_reused',
  });
  expect(refreshTokens.tokens).toHaveLength(2);
  expect(refreshTokens.tokens.every((token) => token.revokedAt !== null)).toBe(true);
});

it('fails with refresh_token_expired for an expired token', async () => {
  const { useCase, refreshTokens } = setup();
  await storeToken(refreshTokens, 'raw-1', { expiresAt: new Date(Date.now() - 1000) });
  await expect(useCase.execute('raw-1')).rejects.toMatchObject({
    status: 401,
    code: 'refresh_token_expired',
  });
  expect(refreshTokens.tokens).toHaveLength(1);
});

it('treats a closed account as invalid and revokes the family', async () => {
  const { useCase, refreshTokens, users } = setup();
  await storeToken(refreshTokens, 'raw-1');
  users.closedAt.set('user-1', new Date());

  await expect(useCase.execute('raw-1')).rejects.toMatchObject({
    status: 401,
    code: 'refresh_token_invalid',
  });

  expect(refreshTokens.tokens).toHaveLength(1);
  expect(refreshTokens.tokens.every((token) => token.revokedAt !== null)).toBe(true);
});

it('answers 403 account_suspended for the token of a suspended account', async () => {
  const { useCase, refreshTokens, access, clock } = setup();
  await storeToken(refreshTokens, 'raw-1');
  await access.suspend(
    idleTx,
    {
      userId: 'user-1',
      reason: 'Conteúdo ofensivo',
      caseId: null,
      actorId: 's',
      expectedVersion: null,
      days: 7,
    },
    clock.now(),
  );
  await expect(useCase.execute('raw-1')).rejects.toMatchObject({
    status: 403,
    code: 'account_suspended',
  });
});

it('answers 403 account_banned for the token of a banned account', async () => {
  const { useCase, refreshTokens, access, clock } = setup();
  await storeToken(refreshTokens, 'raw-1');
  await access.ban(
    idleTx,
    {
      userId: 'user-1',
      reason: 'Conteúdo ofensivo',
      caseId: null,
      actorId: 's',
      expectedVersion: null,
    },
    clock.now(),
  );
  await expect(useCase.execute('raw-1')).rejects.toMatchObject({
    status: 403,
    code: 'account_banned',
  });
});
