import { Injectable } from '@nestjs/common';
import { lockFor } from '../../database/advisory-lock';
import type { Tx } from '../../database/tx';
import type {
  GlobalNoticeChange,
  GlobalNoticeRecord,
  GlobalNoticeRepository,
  NewGlobalNotice,
} from '../interfaces/global-notice.repository';

@Injectable()
export class PrismaGlobalNoticeRepository implements GlobalNoticeRepository {
  lock(tx: Tx): Promise<void> {
    return lockFor(tx, 'global-notices');
  }

  insert(tx: Tx, notice: NewGlobalNotice): Promise<GlobalNoticeRecord> {
    return tx.globalNotice.create({ data: { ...notice, status: 'draft' } });
  }

  findById(tx: Tx, id: string): Promise<GlobalNoticeRecord | null> {
    return tx.globalNotice.findUnique({ where: { id } });
  }

  findPublished(tx: Tx): Promise<GlobalNoticeRecord | null> {
    return tx.globalNotice.findFirst({ where: { status: 'published' } });
  }

  list(tx: Tx): Promise<GlobalNoticeRecord[]> {
    return tx.globalNotice.findMany({ orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] });
  }

  async changeIfCurrent(tx: Tx, change: GlobalNoticeChange): Promise<boolean> {
    const result = await tx.globalNotice.updateMany({
      where: { id: change.id, version: change.expectedVersion, status: change.expectedStatus },
      data: {
        ...(change.title === undefined ? {} : { title: change.title }),
        ...(change.text === undefined ? {} : { text: change.text }),
        ...(change.status === undefined ? {} : { status: change.status }),
        ...(change.publishedAt === undefined ? {} : { publishedAt: change.publishedAt }),
        ...(change.retiredAt === undefined ? {} : { retiredAt: change.retiredAt }),
        version: { increment: 1 },
      },
    });
    return result.count === 1;
  }
}
