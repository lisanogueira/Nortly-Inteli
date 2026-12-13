import { Inject, Injectable, Logger } from '@nestjs/common';
import { Moderation } from '../../community';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { Notifier } from '../../notifications';
import { roomLabel } from '../domain/room-schedule';
import {
  ROOM_REMINDER_REPOSITORY,
  type RoomReminderRepository,
} from '../interfaces/room-reminder.repository';
import { ROOM_REPOSITORY, type RoomRepository } from '../interfaces/room.repository';

const millisecondsPerMinute = 60_000;

@Injectable()
export class NotifyStartingRoomsUseCase {
  private readonly logger = new Logger(NotifyStartingRoomsUseCase.name);

  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepository,
    @Inject(ROOM_REMINDER_REPOSITORY) private readonly reminders: RoomReminderRepository,
    @Inject(Moderation) private readonly moderation: Moderation,
    @Inject(Notifier) private readonly notifier: Notifier,
  ) {}

  async execute(at: Date): Promise<number> {
    const until = new Date(
      at.getTime() + productRules.roomStartingLeadMinutes * millisecondsPerMinute,
    );
    const starting = await this.database.transaction(async (tx) => {
      const rooms = await this.rooms.listStartingBetween(tx, at, until);
      const reminders = await this.reminders.listByRooms(
        tx,
        rooms.map((room) => room.id),
      );
      return { rooms, reminders };
    });
    let pushed = 0;
    for (const room of starting.rooms) {
      const body = `${room.name} começa às ${roomLabel(room.startsAt, at).time}.`;
      for (const { userId } of starting.reminders.filter((item) => item.roomId === room.id)) {
        try {
          const message = await this.database.transaction(async (tx) => {
            const hidden = await this.moderation.hiddenFor(tx, userId);
            if (hidden.blockedUserIds.has(room.creatorId)) return null;
            return this.notifier.notify(tx, {
              userId,
              kind: 'room',
              preference: 'studyRooms',
              title: 'Sala começando',
              body,
              dedupeKey: `room-starting:${room.id}`,
              actorId: room.creatorId,
              at,
            });
          });
          await this.notifier.deliver(message);
          if (message) pushed += 1;
        } catch {
          this.logger.warn({ userId, job: 'room-starting' }, 'room reminder failed for recipient');
        }
      }
    }
    return pushed;
  }
}
