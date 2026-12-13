import type { Tx } from '../../database/tx';

export interface RoomRecord {
  id: string;
  name: string;
  careerId: string;
  creatorId: string;
  startsAt: Date;
  focusMinutes: 25 | 50;
  capacity: number;
  cancelledAt: Date | null;
  removedAt: Date | null;
}

export interface NewRoom extends Omit<RoomRecord, 'removedAt'> {
  removedAt?: Date | null;
  createdAt: Date;
}

export interface RoomRepository {
  create(tx: Tx, room: NewRoom): Promise<void>;
  find(tx: Tx, roomId: string): Promise<RoomRecord | null>;
  lock(tx: Tx, roomId: string): Promise<RoomRecord | null>;
  listOpen(tx: Tx, startedAfter: Date): Promise<RoomRecord[]>;
  listStartingBetween(tx: Tx, after: Date, until: Date): Promise<RoomRecord[]>;
  cancel(tx: Tx, roomId: string, at: Date): Promise<void>;
  cancelOpenByCreator(tx: Tx, creatorId: string, startedAfter: Date, at: Date): Promise<string[]>;
}

export const ROOM_REPOSITORY = Symbol('ROOM_REPOSITORY');
