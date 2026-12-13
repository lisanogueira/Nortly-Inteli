import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { Moderation } from '../../community';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { roomPhase } from '../domain/room-schedule';
import type { RoomList } from '../dtos/room.dto';
import { ROOM_REPOSITORY, type RoomRepository } from '../interfaces/room.repository';
import { RoomViews } from '../room-views';

@Injectable()
export class ListRoomsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepository,
    @Inject(Moderation) private readonly moderation: Moderation,
    @Inject(RoomViews) private readonly views: RoomViews,
  ) {}

  execute(userId: string): Promise<RoomList> {
    return this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const hidden = await this.moderation.hiddenFor(tx, userId);
      const windowStart = new Date(now.getTime() - productRules.roomLiveMinutes * 60_000);
      const open = (await this.rooms.listOpen(tx, windowStart)).filter(
        (room) => !hidden.rooms.has(room.id) && !hidden.blockedUserIds.has(room.creatorId),
      );
      const isLive = (startsAt: Date) =>
        roomPhase(startsAt, now, productRules.roomLiveMinutes) === 'live';
      const ordered = [...open].sort(
        (a, b) =>
          Number(isLive(b.startsAt)) - Number(isLive(a.startsAt)) ||
          a.startsAt.getTime() - b.startsAt.getTime(),
      );
      return { rooms: await this.views.summaries(tx, userId, ordered, now) };
    });
  }
}
