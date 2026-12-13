import type {
  AccountFacts,
  AccountSanctionRepository,
  SanctionRecord,
} from '../../src/auth/interfaces/account-sanction.repository';

export class FakeAccountSanctionRepository implements AccountSanctionRepository {
  readonly sanctions: SanctionRecord[] = [];
  readonly facts = new Map<string, AccountFacts>();

  addUser(userId: string, facts: Partial<AccountFacts> = {}): void {
    this.facts.set(userId, { closedAt: null, adminVersion: 1, passwordChangedAt: null, ...facts });
  }

  findFacts(_tx: unknown, userId: string): Promise<AccountFacts | null> {
    const facts = this.facts.get(userId);
    return Promise.resolve(facts ? { ...facts } : null);
  }

  insert(_tx: unknown, record: SanctionRecord): Promise<void> {
    this.sanctions.push({ ...record });
    return Promise.resolve();
  }

  find(_tx: unknown, id: string): Promise<SanctionRecord | null> {
    const found = this.sanctions.find((row) => row.id === id);
    return Promise.resolve(found ? { ...found } : null);
  }

  listForUser(_tx: unknown, userId: string): Promise<SanctionRecord[]> {
    return Promise.resolve(
      this.sanctions
        .filter((row) => row.userId === userId)
        .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime() || (a.id < b.id ? 1 : -1))
        .map((row) => ({ ...row })),
    );
  }

  lift(_tx: unknown, ids: readonly string[], at: Date, liftedBy: string): Promise<number> {
    const rows = this.sanctions.filter((row) => ids.includes(row.id) && row.liftedAt === null);
    for (const row of rows) Object.assign(row, { liftedAt: at, liftedBy });
    return Promise.resolve(rows.length);
  }

  bumpVersion(_tx: unknown, userId: string, expected: number | null): Promise<number | null> {
    const facts = this.facts.get(userId);
    if (!facts || (expected !== null && facts.adminVersion !== expected)) {
      return Promise.resolve(null);
    }
    facts.adminVersion += 1;
    return Promise.resolve(facts.adminVersion);
  }
}
