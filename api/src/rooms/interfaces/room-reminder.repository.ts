import type { Tx } from '../../database/tx';

export interface RoomReminderRepository {
  listByRooms(tx: Tx, roomIds: readonly string[]): Promise<{ roomId: string; userId: string }[]>;
  add(tx: Tx, roomId: string, userId: string, at: Date): Promise<void>;
  toggle(tx: Tx, roomId: string, userId: string, at: Date): Promise<boolean>;
  deleteByUser(tx: Tx, userId: string): Promise<void>;
}

export const ROOM_REMINDER_REPOSITORY = Symbol('ROOM_REMINDER_REPOSITORY');
