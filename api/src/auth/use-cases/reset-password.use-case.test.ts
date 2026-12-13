import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase, idleTx } from '../../../test/fakes/database';
import { FakePasswordHasher } from '../../../test/fakes/password-hasher';
import { FakePasswordResetTokenRepository } from '../../../test/fakes/password-reset-token-repository';
import { FakeRefreshTokenRepository } from '../../../test/fakes/refresh-token-repository';
import { FakeUserRepository } from '../../../test/fakes/user-repository';
import { hashToken } from '../../common/ids';
import type { Tx } from '../../database/tx';
import type { UserRecord } from '../interfaces/user.repository';
import { ResetPasswordUseCase } from './reset-password.use-case';

const now = new Date('2026-10-26T12:00:00.000Z');
const hour = 3_600_000;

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

const invalid = {
  status: 422,
  code: 'reset_token_invalid',
  message: 'The reset link is invalid or expired',
};

interface TransactionRunner {
  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T>;
}

function setup(database: TransactionRunner = fakeDatabase()) {
  const users = new FakeUserRepository([ana]);
  const resetTokens = new FakePasswordResetTokenRepository();
  const refreshTokens = new FakeRefreshTokenRepository();
  const accessCache = { invalidate: vi.fn() };
  resetTokens.add(hashToken('good'), {
    id: 'good',
    userId: 'user-ana',
    expiresAt: new Date(now.getTime() + hour),
  });
  const useCase = new ResetPasswordUseCase(
    database,
    users,
    resetTokens,
    refreshTokens,
    new FakePasswordHasher(),
    accessCache,
    new FakeClock(now),
  );
  return { useCase, users, resetTokens, refreshTokens, accessCache };
}

it('changes the password, uses the token and revokes every session', async () => {
  const { useCase, users, resetTokens, refreshTokens, accessCache } = setup();
  await refreshTokens.create(idleTx, {
    id: 'r1',
    userId: 'user-ana',
    tokenHash: 'h1',
    familyId: 'f1',
    expiresAt: new Date(now.getTime() + hour),
  });
  await useCase.execute({ token: 'good', password: 'nova-senha-1' });
  await expect(users.findById(idleTx, 'user-ana')).resolves.toMatchObject({
    passwordHash: 'hashed:nova-senha-1',
  });
  expect(users.passwordChangedAt.get('user-ana')).toEqual(now);
  expect(resetTokens.tokens.get('good')?.usedAt).toEqual(now);
  expect(refreshTokens.tokens[0]?.revokedAt).toEqual(now);
  expect(accessCache.invalidate).toHaveBeenCalledWith('user-ana');
});

it('rejects unknown, used and expired tokens with the same error', async () => {
  const { useCase, users, resetTokens, accessCache } = setup();
  resetTokens.add(hashToken('used'), {
    id: 'used',
    userId: 'user-ana',
    expiresAt: new Date(now.getTime() + hour),
    usedAt: new Date(now.getTime() - hour),
  });
  resetTokens.add(hashToken('old'), {
    id: 'old',
    userId: 'user-ana',
    expiresAt: new Date(now.getTime() - 1),
  });
  for (const token of ['ghost', 'used', 'old']) {
    await expect(useCase.execute({ token, password: 'nova-senha-1' })).rejects.toMatchObject(
      invalid,
    );
  }
  expect(users.users[0]?.passwordHash).toBe('hashed:nortly123');
  expect(accessCache.invalidate).not.toHaveBeenCalled();
});

it('rejects a token that expires exactly now', async () => {
  const { useCase, resetTokens } = setup();
  resetTokens.add(hashToken('edge'), { id: 'edge', userId: 'user-ana', expiresAt: now });
  await expect(useCase.execute({ token: 'edge', password: 'nova-senha-1' })).rejects.toMatchObject(
    invalid,
  );
});

it('invalidates the other open reset tokens of the person', async () => {
  const { useCase, resetTokens } = setup();
  resetTokens.add(hashToken('second'), {
    id: 'second',
    userId: 'user-ana',
    expiresAt: new Date(now.getTime() + hour),
  });
  await useCase.execute({ token: 'good', password: 'nova-senha-1' });
  expect(resetTokens.tokens.get('second')?.usedAt).toEqual(now);
});

it('rejects the token of a closed account', async () => {
  const { useCase, users } = setup();
  await users.close(idleTx, 'user-ana', { email: 'closed@nortly.dev', closedAt: now });
  await expect(useCase.execute({ token: 'good', password: 'nova-senha-1' })).rejects.toMatchObject(
    invalid,
  );
});

it('accepts the token once when markUsed loses the race', async () => {
  const { useCase, users, resetTokens } = setup();
  vi.spyOn(resetTokens, 'markUsed').mockResolvedValue(false);
  const changePassword = vi.spyOn(users, 'changePassword');
  await expect(useCase.execute({ token: 'good', password: 'nova-senha-1' })).rejects.toMatchObject(
    invalid,
  );
  expect(changePassword).not.toHaveBeenCalled();
});

it('invalidates the access cache only after the commit', async () => {
  const failing = {
    async transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
      await fn(idleTx);
      throw new Error('commit failed');
    },
  };
  const { useCase, accessCache } = setup(failing);
  await expect(useCase.execute({ token: 'good', password: 'nova-senha-1' })).rejects.toThrow(
    'commit failed',
  );
  expect(accessCache.invalidate).not.toHaveBeenCalled();
});
