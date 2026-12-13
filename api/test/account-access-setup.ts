import { AccountAccess } from '../src/auth/account-access';
import { FakeAccountSanctionRepository } from './fakes/account-sanction-repository';
import { FakeClock } from './fakes/clock';
import { fakeDatabase, idleTx } from './fakes/database';
import { FakeRefreshTokenRepository } from './fakes/refresh-token-repository';

export function accountAccessKit() {
  const sanctions = new FakeAccountSanctionRepository();
  const tokens = new FakeRefreshTokenRepository();
  const clock = new FakeClock(new Date('2026-10-26T15:00:00Z'));
  const database = fakeDatabase();
  const access = new AccountAccess(sanctions, tokens);
  sanctions.addUser('ana');
  return { sanctions, tokens, clock, database, access, tx: idleTx };
}
