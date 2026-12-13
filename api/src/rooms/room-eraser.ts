import { Inject, Injectable } from '@nestjs/common';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import {
  ROOM_PRESENCE_REPOSITORY,
  type RoomPresenceRepository,
} from './interfaces/room-presence.repository';
import {
  ROOM_REMINDER_REPOSITORY,
  type RoomReminderRepository,
} from './interfaces/room-reminder.repository';
import { ROOM_REPOSITORY, type RoomRepository } from './interfaces/room.repository';

@Injectable()
export class RoomEraser {
  constructor(
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepository,
    @Inject(ROOM_PRESENCE_REPOSITORY) private readonly presences: RoomPresenceRepository,
    @Inject(ROOM_REMINDER_REPOSITORY) private readonly reminders: RoomReminderRepository,
  ) {}

  async eraseMember(tx: Tx, userId: string, at: Date): Promise<void> {
    const liveWindowStart = new Date(at.getTime() - productRules.roomLiveMinutes * 60_000);
    const cancelled = await this.rooms.cancelOpenByCreator(tx, userId, liveWindowStart, at);
    for (const roomId of cancelled) await this.presences.clearRoom(tx, roomId);
    await this.presences.deleteByUser(tx, userId);
    await this.reminders.deleteByUser(tx, userId);
  }
}
