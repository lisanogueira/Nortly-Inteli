import { Injectable } from '@nestjs/common';
import { lockFor } from '../../database/advisory-lock';
import type { Tx } from '../../database/tx';
import type {
  CareerAdminRecord,
  CatalogAdminRepository,
  NewCareer,
} from '../interfaces/catalog-admin.repository';

const adminInclude = {
  currentRevision: { select: { id: true, number: true, publishedAt: true } },
  _count: { select: { enrollments: true, drafts: { where: { discardedAt: null } } } },
} as const;

interface AdminRow {
  id: string;
  name: string;
  published: boolean;
  position: number;
  currentRevision: { id: string; number: number; publishedAt: Date } | null;
  _count: { enrollments: number; drafts: number };
}

function toRecord(row: AdminRow): CareerAdminRecord {
  return {
    id: row.id,
    name: row.name,
    published: row.published,
    position: row.position,
    currentRevision: row.currentRevision,
    enrolledCount: row._count.enrollments,
    openDrafts: row._count.drafts,
  };
}

@Injectable()
export class PrismaCatalogAdminRepository implements CatalogAdminRepository {
  async nextPosition(tx: Tx): Promise<number> {
    await lockFor(tx, 'catalog-career-position');
    const { _max: max } = await tx.career.aggregate({ _max: { position: true } });
    return (max.position ?? 0) + 1;
  }

  async create(tx: Tx, career: NewCareer): Promise<void> {
    await tx.career.create({
      data: {
        id: career.id,
        name: career.name,
        position: career.position,
        published: false,
        summary: '',
        dayToDay: [],
        totalStages: 0,
      },
    });
  }

  async setPublished(tx: Tx, careerId: string, published: boolean): Promise<boolean> {
    const { count } = await tx.career.updateMany({
      where: { id: careerId, published: !published },
      data: { published },
    });
    return count > 0;
  }

  async listCareers(tx: Tx): Promise<CareerAdminRecord[]> {
    const rows = await tx.career.findMany({
      orderBy: { position: 'asc' },
      include: adminInclude,
    });
    return rows.map(toRecord);
  }

  async findCareer(tx: Tx, careerId: string): Promise<CareerAdminRecord | null> {
    const row = await tx.career.findUnique({ where: { id: careerId }, include: adminInclude });
    return row ? toRecord(row) : null;
  }

  async enrollmentsByRevision(tx: Tx, careerId: string): Promise<Map<string, number>> {
    const career = await tx.career.findUnique({
      where: { id: careerId },
      select: { currentRevisionId: true },
    });
    if (!career?.currentRevisionId) return new Map();
    const enrolled = await tx.trailEnrollment.count({ where: { careerId } });
    return new Map([[career.currentRevisionId, enrolled]]);
  }
}
