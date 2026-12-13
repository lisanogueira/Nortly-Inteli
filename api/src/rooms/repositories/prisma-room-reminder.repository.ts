import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type { RoomReminderRepository } from '../interfaces/room-reminder.repository';

@Injectable()
export class PrismaRoomReminderRepository implements RoomReminderRepository {
  listByRooms(tx: Tx, roomIds: readonly string[]): Promise<{ roomId: string; userId: string }[]> {
    return tx.roomReminder.findMany({
      where: { roomId: { in: [...roomIds] }, user: { closedAt: null } },
      orderBy: [{ createdAt: 'asc' }, { userId: 'asc' }],
      select: { roomId: true, userId: true },
    });
  }

  async add(tx: Tx, roomId: string, userId: string, at: Date): Promise<void> {
    await tx.roomReminder.createMany({
      data: [{ roomId, userId, createdAt: at }],
      skipDuplicates: true,
    });
  }

  async toggle(tx: Tx, roomId: string, userId: string, at: Date): Promise<boolean> {
    const removed = await tx.roomReminder.deleteMany({ where: { roomId, userId } });
    if (removed.count > 0) return false;
    await this.add(tx, roomId, userId, at);
    return true;
  }

  async deleteByUser(tx: Tx, userId: string): Promise<void> {
    await tx.roomReminder.deleteMany({ where: { userId } });
  }
}
