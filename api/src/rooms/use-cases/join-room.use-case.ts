import { Inject, Injectable } from '@nestjs/common';
import { ConflictError, GoneError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { roomPhase } from '../domain/room-schedule';
import type { RoomDetail } from '../dtos/room.dto';
import {
  ROOM_PRESENCE_REPOSITORY,
  type RoomPresenceRepository,
} from '../interfaces/room-presence.repository';
import { RoomAccess } from '../room-access';
import { RoomViews } from '../room-views';

@Injectable()
export class JoinRoomUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(RoomAccess) private readonly access: RoomAccess,
    @Inject(ROOM_PRESENCE_REPOSITORY) private readonly presences: RoomPresenceRepository,
    @Inject(RoomViews) private readonly views: RoomViews,
  ) {}

  execute(userId: string, roomId: string): Promise<RoomDetail> {
    return this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const room = await this.access.require(tx, userId, roomId, now, true);
      if (room.cancelledAt) throw new GoneError('room_cancelled', 'The room was cancelled');
      if (roomPhase(room.startsAt, now, productRules.roomLiveMinutes) === 'scheduled') {
        throw new ConflictError('room_not_started', 'The room has not started yet');
      }
      const mine = await this.presences.findByUser(tx, userId);
      if (mine?.roomId !== roomId) {
        const inside = await this.presences.listByRooms(tx, [roomId]);
        if (inside.length >= room.capacity)
          throw new ConflictError('room_full', 'The room is full');
        await this.presences.enter(tx, { userId, roomId, joinedAt: now });
        await this.presences.recordVisit(tx, roomId, userId, now);
      }
      return this.views.detail(tx, userId, room, now);
    });
  }
}
