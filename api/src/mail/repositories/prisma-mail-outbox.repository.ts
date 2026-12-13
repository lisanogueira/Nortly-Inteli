import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  MailOutboxRepository,
  NewOutboxMessage,
  OutboxMessage,
  OutboxStatus,
} from '../interfaces/mail-outbox.repository';

@Injectable()
export class PrismaMailOutboxRepository implements MailOutboxRepository {
  async insert(tx: Tx, message: NewOutboxMessage): Promise<void> {
    await tx.mailOutbox.create({ data: { ...message, status: 'pending', attempts: 0 } });
  }

  listDue(tx: Tx, maxAttempts: number, limit: number): Promise<OutboxMessage[]> {
    return tx.mailOutbox.findMany({
      where: { status: { in: ['pending', 'failed'] }, attempts: { lt: maxAttempts } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: limit,
    });
  }

  async claim(tx: Tx, id: string, attempts: number): Promise<boolean> {
    const result = await tx.mailOutbox.updateMany({
      where: { id, attempts, status: { in: ['pending', 'failed'] } },
      data: { attempts: attempts + 1 },
    });
    return result.count === 1;
  }

  async findStatuses(tx: Tx, ids: readonly string[]): Promise<Map<string, OutboxStatus>> {
    if (ids.length === 0) return new Map();
    const rows = await tx.mailOutbox.findMany({
      where: { id: { in: [...ids] } },
      select: { id: true, status: true },
    });
    return new Map(rows.map((row) => [row.id, row.status]));
  }

  async markSent(tx: Tx, id: string, at: Date): Promise<void> {
    await tx.mailOutbox.updateMany({
      where: { id, status: { not: 'sent' } },
      data: { status: 'sent', sentAt: at, lastError: null },
    });
  }

  async markFailed(tx: Tx, id: string, error: string): Promise<void> {
    await tx.mailOutbox.updateMany({
      where: { id, status: { not: 'sent' } },
      data: { status: 'failed', lastError: error },
    });
  }
}
