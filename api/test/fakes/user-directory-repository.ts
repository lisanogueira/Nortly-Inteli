import { accessStateOf } from '../../src/auth/domain/access-state';
import type {
  DirectoryDetailRow,
  DirectoryQuery,
  DirectoryRow,
  UserDirectoryRepository,
} from '../../src/auth/interfaces/user-directory.repository';
import type { FakeAccountSanctionRepository } from './account-sanction-repository';

export class FakeUserDirectoryRepository implements UserDirectoryRepository {
  readonly rows: DirectoryDetailRow[] = [];

  constructor(private readonly sanctions: FakeAccountSanctionRepository | null = null) {}

  add(overrides: Partial<DirectoryDetailRow> & { id: string }): DirectoryDetailRow {
    const row: DirectoryDetailRow = {
      name: overrides.id,
      email: `${overrides.id}@nortly.dev`,
      createdAt: new Date('2026-10-01T12:00:00Z'),
      closedAt: null,
      adminVersion: 1,
      onboardingCompleted: true,
      sanctions: [],
      career: null,
      ...overrides,
    };
    this.rows.push(row);
    this.sanctions?.addUser(row.id, { closedAt: row.closedAt, adminVersion: row.adminVersion });
    return row;
  }

  countCreatedBetween(_tx: unknown, from: Date, to: Date): Promise<number> {
    const created = this.rows.filter(
      (row) => row.createdAt.getTime() >= from.getTime() && row.createdAt.getTime() <= to.getTime(),
    );
    return Promise.resolve(created.length);
  }

  search(_tx: unknown, query: DirectoryQuery): Promise<DirectoryRow[]> {
    const prefix = query.prefix;
    return Promise.resolve(
      this.rows
        .map((row) => this.live(row))
        .filter((row) => {
          const matchesPrefix =
            prefix === null ||
            row.email.startsWith(prefix.toLowerCase()) ||
            row.name.toLowerCase().startsWith(prefix.toLowerCase());
          const status = accessStateOf(row.closedAt, row.sanctions, query.at).status;
          const matchesStatus = query.status === null || query.status === status;
          const after = query.after;
          const afterCursor =
            after === null ||
            row.createdAt.getTime() < after.at.getTime() ||
            (row.createdAt.getTime() === after.at.getTime() && row.id > after.id);
          return matchesPrefix && matchesStatus && afterCursor;
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? -1 : 1))
        .slice(0, query.limit),
    );
  }

  find(_tx: unknown, id: string): Promise<DirectoryDetailRow | null> {
    const row = this.rows.find((candidate) => candidate.id === id);
    return Promise.resolve(row ? this.live(row) : null);
  }

  private live(row: DirectoryDetailRow): DirectoryDetailRow {
    if (!this.sanctions) return row;
    const facts = this.sanctions.facts.get(row.id);
    return {
      ...row,
      closedAt: facts?.closedAt ?? row.closedAt,
      adminVersion: facts?.adminVersion ?? row.adminVersion,
      sanctions: [
        ...row.sanctions,
        ...this.sanctions.sanctions.filter((entry) => entry.userId === row.id),
      ],
    };
  }
}
