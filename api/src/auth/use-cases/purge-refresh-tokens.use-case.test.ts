import { fakeDatabase } from '../../../test/fakes/database';
import { FakeRefreshTokenRepository } from '../../../test/fakes/refresh-token-repository';
import { productRules } from '../../config/product-rules';
import { PurgeRefreshTokensUseCase } from './purge-refresh-tokens.use-case';

const now = new Date('2026-10-27T03:30:00.000Z');
const minute = 60_000;

async function addToken(
  repository: FakeRefreshTokenRepository,
  id: string,
  expiresAt: Date,
  revoked = false,
): Promise<void> {
  await repository.create(null, {
    id,
    userId: 'user-1',
    tokenHash: `hash-${id}`,
    familyId: 'family-1',
    expiresAt,
  });
  if (revoked) await repository.revoke(null, id, now);
}

function build() {
  const repository = new FakeRefreshTokenRepository();
  return { repository, useCase: new PurgeRefreshTokensUseCase(fakeDatabase(), repository) };
}

it('deletes only tokens that expired before the instant', async () => {
  const { repository, useCase } = build();
  await addToken(repository, 'expired', new Date(now.getTime() - minute));
  await addToken(repository, 'live', new Date(now.getTime() + minute));
  await addToken(repository, 'revoked-but-live', new Date(now.getTime() + minute), true);
  await expect(useCase.execute(now)).resolves.toBe(1);
  expect(repository.tokens.map((token) => token.id)).toEqual(['live', 'revoked-but-live']);
});

it('keeps going in batches until a short batch', async () => {
  const { repository, useCase } = build();
  const expiredAt = new Date(now.getTime() - minute);
  for (let index = 0; index < 2501; index += 1) await addToken(repository, `t${index}`, expiredAt);
  await expect(useCase.execute(now)).resolves.toBe(2501);
  expect(repository.deleteExpiredLimits).toEqual(
    Array(3).fill(productRules.refreshTokenPurgeBatch),
  );
});
