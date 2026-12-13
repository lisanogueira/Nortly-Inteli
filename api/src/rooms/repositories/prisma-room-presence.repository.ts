import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  RoomPresenceRecord,
  RoomPresenceRepository,
} from '../interfaces/room-presence.repository';

@Injectable()
export class PrismaRoomPresenceRepository implements RoomPresenceRepository {
  listByRooms(tx: Tx, roomIds: readonly string[]): Promise<RoomPresenceRecord[]> {
    return tx.roomPresence.findMany({
      where: { roomId: { in: [...roomIds] }, user: { closedAt: null } },
      orderBy: [{ joinedAt: 'asc' }, { userId: 'asc' }],
    });
  }

  findByUser(tx: Tx, userId: string): Promise<RoomPresenceRecord | null> {
    return tx.roomPresence.findUnique({ where: { userId } });
  }

  async enter(tx: Tx, presence: { userId: string; roomId: string; joinedAt: Date }): Promise<void> {
    await tx.roomPresence.upsert({
      where: { userId: presence.userId },
      create: { ...presence, streakCounted: false },
      update: { roomId: presence.roomId, joinedAt: presence.joinedAt, streakCounted: false },
    });
  }

  async leave(tx: Tx, userId: string, roomId: string): Promise<void> {
    await tx.roomPresence.deleteMany({ where: { userId, roomId } });
  }

  async clearRoom(tx: Tx, roomId: string): Promise<void> {
    await tx.roomPresence.deleteMany({ where: { roomId } });
  }

  async markCounted(tx: Tx, userId: string, roomId: string): Promise<boolean> {
    const result = await tx.roomPresence.updateMany({
      where: { userId, roomId, streakCounted: false },
      data: { streakCounted: true },
    });
    return result.count > 0;
  }

  async recordVisit(tx: Tx, roomId: string, userId: string, at: Date): Promise<void> {
    await tx.roomVisit.createMany({
      data: [{ roomId, userId, firstJoinedAt: at }],
      skipDuplicates: true,
    });
  }

  async hasVisited(tx: Tx, userId: string): Promise<boolean> {
    return (await tx.roomVisit.count({ where: { userId } })) > 0;
  }

  async deleteByUser(tx: Tx, userId: string): Promise<void> {
    await tx.roomPresence.deleteMany({ where: { userId } });
  }
}
