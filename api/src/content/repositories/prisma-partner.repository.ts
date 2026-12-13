import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  NewPartner,
  PartnerChange,
  PartnerRecord,
  PartnerRepository,
} from '../interfaces/partner.repository';

const withMaterialCount = { _count: { select: { materials: true } } } as const;

interface PartnerRow extends Omit<PartnerRecord, 'materials'> {
  _count: { materials: number };
}

function toRecord({ _count, ...partner }: PartnerRow): PartnerRecord {
  return { ...partner, materials: _count.materials };
}

@Injectable()
export class PrismaPartnerRepository implements PartnerRepository {
  async insert(tx: Tx, partner: NewPartner): Promise<PartnerRecord> {
    const row = await tx.partner.create({
      data: { ...partner, updatedAt: partner.createdAt },
      include: withMaterialCount,
    });
    return toRecord(row);
  }

  async findById(tx: Tx, id: string): Promise<PartnerRecord | null> {
    const row = await tx.partner.findUnique({ where: { id }, include: withMaterialCount });
    return row && toRecord(row);
  }

  async list(tx: Tx): Promise<PartnerRecord[]> {
    const rows = await tx.partner.findMany({
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      include: withMaterialCount,
    });
    return rows.map(toRecord);
  }

  async changeIfVersion(tx: Tx, change: PartnerChange): Promise<boolean> {
    const result = await tx.partner.updateMany({
      where: { id: change.id, version: change.expectedVersion },
      data: {
        ...(change.name === undefined ? {} : { name: change.name }),
        ...(change.url === undefined ? {} : { url: change.url }),
        ...(change.active === undefined ? {} : { active: change.active }),
        version: { increment: 1 },
        updatedAt: change.at,
      },
    });
    return result.count === 1;
  }
}
