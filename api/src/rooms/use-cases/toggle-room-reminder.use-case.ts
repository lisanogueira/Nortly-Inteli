import { Inject, Injectable } from '@nestjs/common';
import { GoneError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import type { RemindResult } from '../dtos/room.dto';
import {
  ROOM_REMINDER_REPOSITORY,
  type RoomReminderRepository,
} from '../interfaces/room-reminder.repository';
import { RoomAccess } from '../room-access';

@Injectable()
export class ToggleRoomReminderUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(RoomAccess) private readonly access: RoomAccess,
    @Inject(ROOM_REMINDER_REPOSITORY) private readonly reminders: RoomReminderRepository,
  ) {}

  execute(userId: string, roomId: string): Promise<RemindResult> {
    return this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const room = await this.access.require(tx, userId, roomId, now);
      if (room.cancelledAt) throw new GoneError('room_cancelled', 'The room was cancelled');
      return { reminded: await this.reminders.toggle(tx, roomId, userId, now) };
    });
  }
}
