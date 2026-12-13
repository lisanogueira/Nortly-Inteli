import { createCasesFixture } from './case-fixtures';
import { createUsersFixture, type MockUser } from './user-fixtures';

export const cases = createCasesFixture();
export const users = createUsersFixture();

export const day = 86_400_000;

export function liftActive(user: MockUser) {
  user.sanctions.forEach((sanction) => {
    sanction.liftedAt ??= new Date().toISOString();
  });
}

export function addSanction(
  user: MockUser,
  kind: 'suspension' | 'ban',
  reason: string,
  days?: number,
) {
  const now = Date.now();
  user.sanctions.unshift({
    id: crypto.randomUUID(),
    kind,
    reason,
    startsAt: new Date(now).toISOString(),
    endsAt: days ? new Date(now + days * day).toISOString() : null,
    liftedAt: null,
  });
}

export function liftSuspension(user: MockUser) {
  liftActive(user);
  user.status = 'open';
  user.version += 1;
}

export function applySuspension(user: MockUser, reason: string, days: number) {
  liftActive(user);
  addSanction(user, 'suspension', reason, days);
  user.status = 'suspended';
  user.version += 1;
}
