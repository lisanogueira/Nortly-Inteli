import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type { NewRoom, RoomRecord, RoomRepository } from '../interfaces/room.repository';

interface RoomRow {
  id: string;
  name: string;
  careerId: string;
  creatorId: string;
  startsAt: Date;
  focusMinutes: number;
  capacity: number;
  cancelledAt: Date | null;
  removedAt: Date | null;
}

function toRecord(row: RoomRow): RoomRecord {
  return {
    id: row.id,
    name: row.name,
    careerId: row.careerId,
    creatorId: row.creatorId,
    startsAt: row.startsAt,
    focusMinutes: row.focusMinutes === 25 ? 25 : 50,
    capacity: row.capacity,
    cancelledAt: row.cancelledAt,
    removedAt: row.removedAt,
  };
}

@Injectable()
export class PrismaRoomRepository implements RoomRepository {
  async create(tx: Tx, room: NewRoom): Promise<void> {
    await tx.studyRoom.create({ data: room });
  }

  async find(tx: Tx, roomId: string): Promise<RoomRecord | null> {
    const row = await tx.studyRoom.findUnique({ where: { id: roomId } });
    return row ? toRecord(row) : null;
  }

  async lock(tx: Tx, roomId: string): Promise<RoomRecord | null> {
    await tx.$queryRaw`select id from study_rooms where id = ${roomId} for update`;
    return this.find(tx, roomId);
  }

  async listOpen(tx: Tx, startedAfter: Date): Promise<RoomRecord[]> {
    const rows = await tx.studyRoom.findMany({
      where: {
        startsAt: { gt: startedAfter },
        cancelledAt: null,
        removedAt: null,
        creator: { closedAt: null },
      },
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toRecord);
  }

  async listStartingBetween(tx: Tx, after: Date, until: Date): Promise<RoomRecord[]> {
    const rows = await tx.studyRoom.findMany({
      where: {
        startsAt: { gt: after, lte: until },
        cancelledAt: null,
        removedAt: null,
        creator: { closedAt: null },
      },
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toRecord);
  }

  async cancel(tx: Tx, roomId: string, at: Date): Promise<void> {
    await tx.studyRoom.update({ where: { id: roomId }, data: { cancelledAt: at } });
  }

  async cancelOpenByCreator(
    tx: Tx,
    creatorId: string,
    startedAfter: Date,
    at: Date,
  ): Promise<string[]> {
    const open = await tx.studyRoom.findMany({
      where: { creatorId, cancelledAt: null, startsAt: { gt: startedAfter } },
      select: { id: true },
    });
    const ids = open.map((room) => room.id);
    await tx.studyRoom.updateMany({ where: { id: { in: ids } }, data: { cancelledAt: at } });
    return ids;
  }
}
