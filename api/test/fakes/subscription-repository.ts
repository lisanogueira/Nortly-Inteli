import type {
  SubscriptionRecord,
  SubscriptionRepository,
} from '../../src/billing/interfaces/subscription.repository';

export class FakeSubscriptionRepository implements SubscriptionRepository {
  readonly rows: SubscriptionRecord[] = [];
  readonly calls: string[] = [];

  findActive(_tx: unknown, userId: string): Promise<SubscriptionRecord | null> {
    this.calls.push('findActive');
    const row = this.rows.find((candidate) => candidate.userId === userId && !candidate.endedAt);
    return Promise.resolve(row ? { ...row } : null);
  }

  create(
    _tx: unknown,
    record: Omit<SubscriptionRecord, 'cancelAtPeriodEnd' | 'endedAt'>,
  ): Promise<SubscriptionRecord> {
    this.calls.push('create');
    const row = { ...record, cancelAtPeriodEnd: false, endedAt: null };
    this.rows.push(row);
    return Promise.resolve({ ...row });
  }

  setCancelAtPeriodEnd(_tx: unknown, id: string, value: boolean): Promise<SubscriptionRecord> {
    this.calls.push('setCancelAtPeriodEnd');
    const row = this.byId(id);
    row.cancelAtPeriodEnd = value;
    return Promise.resolve({ ...row });
  }

  listDue(_tx: unknown, at: Date): Promise<SubscriptionRecord[]> {
    this.calls.push('listDue');
    return Promise.resolve(
      this.rows
        .filter((row) => !row.endedAt && row.renewsAt.getTime() <= at.getTime())
        .map((row) => ({ ...row })),
    );
  }

  renew(_tx: unknown, id: string, from: Date, to: Date): Promise<boolean> {
    this.calls.push('renew');
    const row = this.rows.find((candidate) => candidate.id === id);
    if (!row || row.endedAt || row.renewsAt.getTime() !== from.getTime()) {
      return Promise.resolve(false);
    }
    row.renewsAt = to;
    return Promise.resolve(true);
  }

  end(_tx: unknown, id: string, at: Date): Promise<void> {
    this.calls.push('end');
    const row = this.byId(id);
    row.endedAt ??= at;
    return Promise.resolve();
  }

  lockUser(): Promise<void> {
    this.calls.push('lockUser');
    return Promise.resolve();
  }

  private byId(id: string): SubscriptionRecord {
    const row = this.rows.find((candidate) => candidate.id === id);
    if (!row) throw new Error(`subscription ${id} not found`);
    return row;
  }
}
