import type {
  IdempotencyRecord,
  IdempotencyRepository,
} from '../../src/audit/interfaces/idempotency.repository';

export class FakeIdempotencyRepository implements IdempotencyRepository {
  readonly records: IdempotencyRecord[] = [];
  readonly locks: string[] = [];

  lock(_tx: unknown, memberId: string, key: string): Promise<void> {
    this.locks.push(`idem:${memberId}:${key}`);
    return Promise.resolve();
  }

  find(_tx: unknown, memberId: string, key: string): Promise<IdempotencyRecord | null> {
    const found = this.records.find((record) => record.memberId === memberId && record.key === key);
    return Promise.resolve(found ? { ...found } : null);
  }

  insert(_tx: unknown, record: IdempotencyRecord): Promise<void> {
    this.records.push({ ...record });
    return Promise.resolve();
  }

  deleteCreatedBefore(_tx: unknown, cutoff: Date): Promise<number> {
    const kept = this.records.filter((record) => record.createdAt >= cutoff);
    const removed = this.records.length - kept.length;
    this.records.splice(0, this.records.length, ...kept);
    return Promise.resolve(removed);
  }
}
