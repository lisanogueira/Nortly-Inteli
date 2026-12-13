import { Injectable } from '@nestjs/common';
import { lockFor } from '../../database/advisory-lock';
import type { Tx } from '../../database/tx';
import type {
  NotificationRepository,
  NotificationRow,
} from '../interfaces/notification.repository';

function visibleTo(userId: string) {
  return {
    userId,
    OR: [{ actorId: null }, { actor: { blocksReceived: { none: { blockerId: userId } } } }],
  };
}

@Injectable()
export class PrismaNotificationRepository implements NotificationRepository {
  async insertIfAbsent(
    tx: Tx,
    row: Omit<NotificationRow, 'readAt' | 'pushedAt'>,
  ): Promise<boolean> {
    const result = await tx.notification.createMany({ data: [row], skipDuplicates: true });
    return result.count > 0;
  }

  lockPushQuota(tx: Tx, userId: string): Promise<void> {
    return lockFor(tx, `push:${userId}`);
  }

  async markPushed(tx: Tx, id: string, at: Date): Promise<void> {
    await tx.notification.update({ where: { id }, data: { pushedAt: at } });
  }

  countPushedBetween(tx: Tx, userId: string, start: Date, end: Date): Promise<number> {
    return tx.notification.count({ where: { userId, pushedAt: { gte: start, lt: end } } });
  }

  list(tx: Tx, userId: string, limit: number): Promise<NotificationRow[]> {
    return tx.notification.findMany({
      where: visibleTo(userId),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });
  }

  async markRead(tx: Tx, userId: string, id: string, at: Date): Promise<boolean> {
    const row = await tx.notification.findFirst({ where: { id, userId } });
    if (!row) return false;
    if (!row.readAt) await tx.notification.update({ where: { id }, data: { readAt: at } });
    return true;
  }

  countUnread(tx: Tx, userId: string): Promise<number> {
    return tx.notification.count({ where: { ...visibleTo(userId), readAt: null } });
  }

  async deleteByActor(tx: Tx, actorId: string): Promise<void> {
    await tx.notification.deleteMany({ where: { actorId } });
  }
}
