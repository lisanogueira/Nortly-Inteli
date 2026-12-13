import type {
  NewPartner,
  PartnerChange,
  PartnerRecord,
  PartnerRepository,
} from '../../src/content/interfaces/partner.repository';
import type { Tx } from '../../src/database/tx';

export class FakePartnerRepository implements PartnerRepository {
  readonly rows: PartnerRecord[] = [];

  insert(_tx: Tx, partner: NewPartner): Promise<PartnerRecord> {
    const record = {
      ...partner,
      active: true,
      version: 1,
      updatedAt: partner.createdAt,
      materials: 0,
    };
    this.rows.push(record);
    return Promise.resolve({ ...record });
  }

  findById(_tx: Tx, id: string): Promise<PartnerRecord | null> {
    const row = this.rows.find((candidate) => candidate.id === id);
    return Promise.resolve(row ? { ...row } : null);
  }

  list(): Promise<PartnerRecord[]> {
    const sorted = [...this.rows].sort((a, b) => a.name.localeCompare(b.name));
    return Promise.resolve(sorted.map((row) => ({ ...row })));
  }

  changeIfVersion(_tx: Tx, change: PartnerChange): Promise<boolean> {
    const row = this.rows.find((candidate) => candidate.id === change.id);
    if (!row) return Promise.resolve(false);
    if (row.version !== change.expectedVersion) return Promise.resolve(false);
    if (change.name !== undefined) row.name = change.name;
    if (change.url !== undefined) row.url = change.url;
    if (change.active !== undefined) row.active = change.active;
    row.version += 1;
    row.updatedAt = change.at;
    return Promise.resolve(true);
  }
}
