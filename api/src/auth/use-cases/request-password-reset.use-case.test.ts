import { FakeClock } from '../../../test/fakes/clock';
import { fakeDatabase } from '../../../test/fakes/database';
import { FakeUserRepository } from '../../../test/fakes/user-repository';
import { hashToken } from '../../common/ids';
import type { Mailer } from '../../mail';
import type { PasswordResetTokenRepository } from '../interfaces/password-reset-token.repository';
import type { UserRecord } from '../interfaces/user.repository';
import { RequestPasswordResetUseCase } from './request-password-reset.use-case';

const now = new Date('2026-10-21T12:00:00.000Z');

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
  id: 'user-oauth',
  email: 'oauth@nortly.dev',
  passwordHash: null,
  provider: 'google',
};

function setup() {
  const mailer = { delivers: true, send: vi.fn<Mailer['send']>().mockResolvedValue() };
  const resetTokens = { create: vi.fn<PasswordResetTokenRepository['create']>() };
  const logger = { warn: vi.fn() };
  const useCase = new RequestPasswordResetUseCase(
    fakeDatabase(),
    new FakeUserRepository([ana, oauthOnly]),
    resetTokens,
    mailer,
    new FakeClock(now),
    { APP_URL: 'http://127.0.0.1:5180', PASSWORD_RESET_TTL_MINUTES: 60 },
    logger,
  );
  return { useCase, mailer, resetTokens, logger };
}

it('sends a reset link to an email account', async () => {
  const { useCase, mailer, resetTokens } = setup();
  await useCase.execute({ email: '  ANA@Nortly.dev ' });
  expect(mailer.send).toHaveBeenCalledWith(
    expect.objectContaining({
      to: 'ana@nortly.dev',
      subject: 'Redefinir sua senha no Nortly',
      text: expect.stringContaining('http://127.0.0.1:5180/redefinir-senha?token=') as unknown,
    }),
  );
  expect(resetTokens.create).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({
      userId: 'user-ana',
      expiresAt: new Date(now.getTime() + 60 * 60_000),
    }),
  );
});

it('stores only the hash of the token that goes in the link', async () => {
  const { useCase, mailer, resetTokens } = setup();
  await useCase.execute({ email: 'ana@nortly.dev' });
  const [message] = mailer.send.mock.calls[0] ?? [];
  const raw = new URL(message?.text.match(/https?:\S+/)?.[0] ?? '').searchParams.get('token');
  expect(raw).toBeTruthy();
  expect(resetTokens.create).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ tokenHash: hashToken(raw ?? '') }),
  );
});

it('does nothing for an unknown email', async () => {
  const { useCase, mailer, resetTokens } = setup();
  await useCase.execute({ email: 'ninguem@nortly.dev' });
  expect(mailer.send).not.toHaveBeenCalled();
  expect(resetTokens.create).not.toHaveBeenCalled();
});

it('does nothing for an oauth-only account', async () => {
  const { useCase, mailer, resetTokens } = setup();
  await useCase.execute({ email: 'oauth@nortly.dev' });
  expect(mailer.send).not.toHaveBeenCalled();
  expect(resetTokens.create).not.toHaveBeenCalled();
});

it('swallows mailer failures and logs a warning', async () => {
  const { useCase, mailer, logger } = setup();
  mailer.send.mockRejectedValue(new Error('smtp down'));
  await expect(useCase.execute({ email: 'ana@nortly.dev' })).resolves.toBeUndefined();
  expect(logger.warn).toHaveBeenCalledTimes(1);
});
