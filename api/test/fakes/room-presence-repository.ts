import type {
  RoomPresenceRecord,
  RoomPresenceRepository,
} from '../../src/rooms/interfaces/room-presence.repository';

export class FakeRoomPresenceRepository implements RoomPresenceRepository {
  readonly presences = new Map<string, RoomPresenceRecord>();
  readonly visits = new Set<string>();

  listByRooms(_tx: unknown, roomIds: readonly string[]): Promise<RoomPresenceRecord[]> {
    return Promise.resolve(
      [...this.presences.values()]
        .filter((presence) => roomIds.includes(presence.roomId))
        .map((presence) => ({ ...presence })),
    );
  }

  findByUser(_tx: unknown, userId: string): Promise<RoomPresenceRecord | null> {
    const presence = this.presences.get(userId);
    return Promise.resolve(presence ? { ...presence } : null);
  }

  enter(_tx: unknown, presence: { userId: string; roomId: string; joinedAt: Date }): Promise<void> {
    this.presences.set(presence.userId, { ...presence, streakCounted: false });
    return Promise.resolve();
  }

  leave(_tx: unknown, userId: string, roomId: string): Promise<void> {
    if (this.presences.get(userId)?.roomId === roomId) this.presences.delete(userId);
    return Promise.resolve();
  }

  clearRoom(_tx: unknown, roomId: string): Promise<void> {
    for (const [userId, presence] of this.presences) {
      if (presence.roomId === roomId) this.presences.delete(userId);
    }
    return Promise.resolve();
  }

  markCounted(_tx: unknown, userId: string, roomId: string): Promise<boolean> {
    const presence = this.presences.get(userId);
    if (presence?.roomId !== roomId || presence.streakCounted) {
      return Promise.resolve(false);
    }
    presence.streakCounted = true;
    return Promise.resolve(true);
  }

  recordVisit(_tx: unknown, roomId: string, userId: string): Promise<void> {
    this.visits.add(`${roomId}:${userId}`);
    return Promise.resolve();
  }

  hasVisited(_tx: unknown, userId: string): Promise<boolean> {
    return Promise.resolve([...this.visits].some((visit) => visit.endsWith(`:${userId}`)));
  }

  deleteByUser(_tx: unknown, userId: string): Promise<void> {
    this.presences.delete(userId);
    return Promise.resolve();
  }
}
