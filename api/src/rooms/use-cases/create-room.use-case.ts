import { Inject, Injectable } from '@nestjs/common';
import { UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { addDays, atDayTime, dayKey } from '../../common/sao-paulo-time';
import { productRules } from '../../config/product-rules';
import { CONTENT_REPOSITORY, type ContentRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { FeatureFlags } from '../../settings';
import { roomPhase } from '../domain/room-schedule';
import type { RoomBody, RoomSummary } from '../dtos/room.dto';
import {
  ROOM_REMINDER_REPOSITORY,
  type RoomReminderRepository,
} from '../interfaces/room-reminder.repository';
import { ROOM_REPOSITORY, type RoomRepository } from '../interfaces/room.repository';
import { RoomViews } from '../room-views';

@Injectable()
export class CreateRoomUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepository,
    @Inject(ROOM_REMINDER_REPOSITORY) private readonly reminders: RoomReminderRepository,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
    @Inject(RoomViews) private readonly views: RoomViews,
    @Inject(FeatureFlags) private readonly flags: Pick<FeatureFlags, 'require'>,
  ) {}

  execute(userId: string, body: RoomBody): Promise<RoomSummary> {
    return this.database.transaction(async (tx) => {
      await this.flags.require(tx, 'room_creation');
      const now = this.clock.now();
      const careers = await this.content.listCareers(tx);
      if (!careers.some((career) => career.published && career.id === body.careerId)) {
        throw new UnprocessableError('invalid_room', 'Unknown or unpublished career');
      }
      const today = dayKey(now);
      const startsAt = atDayTime(body.day === 'today' ? today : addDays(today, 1), body.time);
      if (roomPhase(startsAt, now, productRules.roomLiveMinutes) === 'ended') {
        throw new UnprocessableError('invalid_room', 'The room time already passed');
      }
      const room = {
        id: newId(),
        name: body.name,
        careerId: body.careerId,
        creatorId: userId,
        startsAt,
        focusMinutes: body.focusMinutes,
        capacity: productRules.roomCapacity,
        cancelledAt: null,
        removedAt: null,
        createdAt: now,
      };
      await this.rooms.create(tx, room);
      await this.reminders.add(tx, room.id, userId, now);
      const [summary] = await this.views.summaries(tx, userId, [room], now);
      if (!summary) throw new UnprocessableError('invalid_room', 'The room could not be created');
      return summary;
    });
  }
}
