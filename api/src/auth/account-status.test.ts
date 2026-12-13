import { FakeAccountSanctionRepository } from '../../test/fakes/account-sanction-repository';
import { FakeClock } from '../../test/fakes/clock';
import { fakeDatabase, idleTx } from '../../test/fakes/database';
import { FakeRefreshTokenRepository } from '../../test/fakes/refresh-token-repository';
import { AccountAccess } from './account-access';
import { AccountStatus } from './account-status';

function setup() {
  const sanctions = new FakeAccountSanctionRepository();
  sanctions.addUser('u1');
  const clock = new FakeClock(new Date('2026-10-26T15:00:00Z'));
  const access = new AccountAccess(sanctions, new FakeRefreshTokenRepository());
  return { sanctions, clock, access, status: new AccountStatus(fakeDatabase(), access, clock) };
}

it('is open for an existing account', async () => {
  const { status } = setup();
  await expect(status.accessOf('u1')).resolves.toEqual({
    state: { status: 'open' },
    passwordChangedAt: null,
  });
});

it('reports when the password last changed', async () => {
  const { sanctions, status } = setup();
  const changedAt = new Date('2026-10-26T14:00:00Z');
  sanctions.addUser('u1', { passwordChangedAt: changedAt });
  await expect(status.accessOf('u1')).resolves.toEqual({
    state: { status: 'open' },
    passwordChangedAt: changedAt,
  });
});

it('is closed for a closed or unknown account', async () => {
  const { sanctions, status } = setup();
  sanctions.addUser('u1', { closedAt: new Date() });
  await expect(status.accessOf('u1')).resolves.toEqual({
    state: { status: 'closed' },
    passwordChangedAt: null,
  });
  await expect(status.accessOf('ghost')).resolves.toEqual({
    state: { status: 'closed' },
    passwordChangedAt: null,
  });
});

it('reports a suspension until the clock passes its end', async () => {
  const { access, clock, status } = setup();
  await access.suspend(
    idleTx,
    {
      userId: 'u1',
      reason: 'Motivo da suspensão',
      caseId: null,
      actorId: 's',
      expectedVersion: null,
      days: 1,
    },
    clock.now(),
  );
  await expect(status.accessOf('u1')).resolves.toMatchObject({ state: { status: 'suspended' } });
  clock.advance(86_400_000);
  await expect(status.accessOf('u1')).resolves.toEqual({
    state: { status: 'open' },
    passwordChangedAt: null,
  });
});
