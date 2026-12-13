import type {
  NewRoom,
  RoomRecord,
  RoomRepository,
} from '../../src/rooms/interfaces/room.repository';

function toRecord(room: NewRoom): RoomRecord {
  return { ...room, removedAt: room.removedAt ?? null };
}

export class FakeRoomRepository implements RoomRepository {
  readonly rooms: NewRoom[] = [];
  readonly closedCreators = new Set<string>();

  create(_tx: unknown, room: NewRoom): Promise<void> {
    this.rooms.push({ ...room });
    return Promise.resolve();
  }

  find(_tx: unknown, roomId: string): Promise<RoomRecord | null> {
    const room = this.rooms.find((candidate) => candidate.id === roomId);
    return Promise.resolve(room ? toRecord(room) : null);
  }

  lock(tx: unknown, roomId: string): Promise<RoomRecord | null> {
    return this.find(tx, roomId);
  }

  listOpen(_tx: unknown, startedAfter: Date): Promise<RoomRecord[]> {
    return Promise.resolve(
      this.rooms
        .filter(
          (room) =>
            room.startsAt.getTime() > startedAfter.getTime() &&
            room.cancelledAt === null &&
            (room.removedAt ?? null) === null &&
            !this.closedCreators.has(room.creatorId),
        )
        .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
        .map(toRecord),
    );
  }

  listStartingBetween(_tx: unknown, after: Date, until: Date): Promise<RoomRecord[]> {
    return Promise.resolve(
      this.rooms
        .filter(
          (room) =>
            room.startsAt.getTime() > after.getTime() &&
            room.startsAt.getTime() <= until.getTime() &&
            room.cancelledAt === null &&
            (room.removedAt ?? null) === null &&
            !this.closedCreators.has(room.creatorId),
        )
        .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
        .map(toRecord),
    );
  }

  cancel(_tx: unknown, roomId: string, at: Date): Promise<void> {
    const room = this.rooms.find((candidate) => candidate.id === roomId);
    if (room) room.cancelledAt = at;
    return Promise.resolve();
  }

  cancelOpenByCreator(
    _tx: unknown,
    creatorId: string,
    startedAfter: Date,
    at: Date,
  ): Promise<string[]> {
    const open = this.rooms.filter(
      (room) =>
        room.creatorId === creatorId &&
        room.cancelledAt === null &&
        room.startsAt.getTime() > startedAfter.getTime(),
    );
    for (const room of open) room.cancelledAt = at;
    return Promise.resolve(open.map((room) => room.id));
  }
}
