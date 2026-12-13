import type { Tx } from '../../database/tx';

export interface RoomPresenceRecord {
  userId: string;
  roomId: string;
  joinedAt: Date;
  streakCounted: boolean;
}

export interface RoomPresenceRepository {
  listByRooms(tx: Tx, roomIds: readonly string[]): Promise<RoomPresenceRecord[]>;
  findByUser(tx: Tx, userId: string): Promise<RoomPresenceRecord | null>;
  enter(tx: Tx, presence: { userId: string; roomId: string; joinedAt: Date }): Promise<void>;
  leave(tx: Tx, userId: string, roomId: string): Promise<void>;
  clearRoom(tx: Tx, roomId: string): Promise<void>;
  markCounted(tx: Tx, userId: string, roomId: string): Promise<boolean>;
  recordVisit(tx: Tx, roomId: string, userId: string, at: Date): Promise<void>;
  hasVisited(tx: Tx, userId: string): Promise<boolean>;
  deleteByUser(tx: Tx, userId: string): Promise<void>;
}

export const ROOM_PRESENCE_REPOSITORY = Symbol('ROOM_PRESENCE_REPOSITORY');
