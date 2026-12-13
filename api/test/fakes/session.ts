import { AccountAccess } from '../../src/auth/account-access';
import { SessionIssuer } from '../../src/auth/session-issuer';
import { type Clock, systemClock } from '../../src/common/clock';
import { FakeAccountSanctionRepository } from './account-sanction-repository';
import type { FakeRefreshTokenRepository } from './refresh-token-repository';
import { FakeTokenSigner } from './token-signer';
import type { FakeUserRepository } from './user-repository';

export const fakeAuthEnv = { ACCESS_TOKEN_TTL_SECONDS: 900, REFRESH_TOKEN_TTL_DAYS: 30 };

export function fakeSessionIssuer(
  refreshTokens: FakeRefreshTokenRepository,
  users: FakeUserRepository,
  signer = new FakeTokenSigner(),
  clock: Clock = systemClock,
  sanctions = new FakeAccountSanctionRepository(),
): SessionIssuer {
  const access = new AccountAccess(sanctions, refreshTokens);
  return new SessionIssuer(signer, refreshTokens, users, clock, fakeAuthEnv, access);
}
