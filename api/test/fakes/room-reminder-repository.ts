import type { RoomReminderRepository } from '../../src/rooms/interfaces/room-reminder.repository';

export class FakeRoomReminderRepository implements RoomReminderRepository {
  readonly reminders: { roomId: string; userId: string }[] = [];

  listByRooms(
    _tx: unknown,
    roomIds: readonly string[],
  ): Promise<{ roomId: string; userId: string }[]> {
    return Promise.resolve(
      this.reminders.filter((reminder) => roomIds.includes(reminder.roomId)).map((r) => ({ ...r })),
    );
  }

  add(_tx: unknown, roomId: string, userId: string): Promise<void> {
    if (!this.has(roomId, userId)) this.reminders.push({ roomId, userId });
    return Promise.resolve();
  }

  toggle(_tx: unknown, roomId: string, userId: string): Promise<boolean> {
    const index = this.reminders.findIndex((r) => r.roomId === roomId && r.userId === userId);
    if (index >= 0) {
      this.reminders.splice(index, 1);
      return Promise.resolve(false);
    }
    this.reminders.push({ roomId, userId });
    return Promise.resolve(true);
  }

  private has(roomId: string, userId: string): boolean {
    return this.reminders.some((r) => r.roomId === roomId && r.userId === userId);
  }

  deleteByUser(_tx: unknown, userId: string): Promise<void> {
    for (let index = this.reminders.length - 1; index >= 0; index -= 1) {
      if (this.reminders[index]?.userId === userId) this.reminders.splice(index, 1);
    }
    return Promise.resolve();
  }
}
