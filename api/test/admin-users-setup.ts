import { UserDetails } from '../src/admin/user-details';
import { UserDirectory } from '../src/auth/user-directory';
import { accountKit } from './account-setup';
import { adminCasesKit } from './admin-cases-setup';
import { FakePlanTierReader } from './fakes/plan-tier-reader';
import { FakeUserDirectoryRepository } from './fakes/user-directory-repository';

export function adminUsersKit() {
  const base = adminCasesKit();
  const directoryRows = new FakeUserDirectoryRepository(base.access.sanctions);
  const directory = new UserDirectory(directoryRows);
  const plans = new FakePlanTierReader();
  const userDetails = new UserDetails(directory, plans, base.cases.moderation);
  const account = accountKit();
  const closure = {
    close: async (tx: Parameters<typeof account.closure.close>[0], userId: string, at: Date) => {
      const closed = await account.closure.close(tx, userId, at);
      const facts = base.access.sanctions.facts.get(userId);
      if (facts) base.access.sanctions.facts.set(userId, { ...facts, closedAt: at });
      return closed;
    },
    release: (closed: Parameters<typeof account.closure.release>[0]) =>
      account.closure.release(closed),
  };
  return { ...base, directoryRows, directory, plans, userDetails, account, closure };
}
