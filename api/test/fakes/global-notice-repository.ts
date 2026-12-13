import type { Tx } from '../../src/database/tx';
import type {
  GlobalNoticeChange,
  GlobalNoticeRecord,
  GlobalNoticeRepository,
  NewGlobalNotice,
} from '../../src/settings/interfaces/global-notice.repository';

export class FakeGlobalNoticeRepository implements GlobalNoticeRepository {
  readonly rows: GlobalNoticeRecord[] = [];

  lock(): Promise<void> {
    return Promise.resolve();
  }

  insert(_tx: Tx, notice: NewGlobalNotice): Promise<GlobalNoticeRecord> {
    const record: GlobalNoticeRecord = {
      ...notice,
      status: 'draft',
      version: 1,
      publishedAt: null,
      retiredAt: null,
    };
    this.rows.push(record);
    return Promise.resolve({ ...record });
  }

  findById(_tx: Tx, id: string): Promise<GlobalNoticeRecord | null> {
    const row = this.rows.find((candidate) => candidate.id === id);
    return Promise.resolve(row ? { ...row } : null);
  }

  findPublished(): Promise<GlobalNoticeRecord | null> {
    const row = this.rows.find((candidate) => candidate.status === 'published');
    return Promise.resolve(row ? { ...row } : null);
  }

  list(): Promise<GlobalNoticeRecord[]> {
    const sorted = [...this.rows].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return Promise.resolve(sorted.map((row) => ({ ...row })));
  }

  changeIfCurrent(_tx: Tx, change: GlobalNoticeChange): Promise<boolean> {
    const row = this.rows.find((candidate) => candidate.id === change.id);
    if (!row) return Promise.resolve(false);
    if (row.version !== change.expectedVersion) return Promise.resolve(false);
    if (row.status !== change.expectedStatus) return Promise.resolve(false);
    if (change.title !== undefined) row.title = change.title;
    if (change.text !== undefined) row.text = change.text;
    if (change.status !== undefined) row.status = change.status;
    if (change.publishedAt !== undefined) row.publishedAt = change.publishedAt;
    if (change.retiredAt !== undefined) row.retiredAt = change.retiredAt;
    row.version += 1;
    return Promise.resolve(true);
  }
}
