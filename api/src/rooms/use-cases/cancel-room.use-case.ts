import { Inject, Injectable } from '@nestjs/common';
import { ForbiddenError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import type { Ok } from '../dtos/room.dto';
import {
  ROOM_PRESENCE_REPOSITORY,
  type RoomPresenceRepository,
} from '../interfaces/room-presence.repository';
import { ROOM_REPOSITORY, type RoomRepository } from '../interfaces/room.repository';
import { RoomAccess } from '../room-access';

@Injectable()
export class CancelRoomUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(RoomAccess) private readonly access: RoomAccess,
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepository,
    @Inject(ROOM_PRESENCE_REPOSITORY) private readonly presences: RoomPresenceRepository,
  ) {}

  execute(userId: string, roomId: string): Promise<Ok> {
    return this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const room = await this.access.require(tx, userId, roomId, now);
      if (room.creatorId !== userId) {
        throw new ForbiddenError('not_creator', 'Only the creator can cancel the room');
      }
      if (!room.cancelledAt) {
        await this.rooms.cancel(tx, roomId, now);
        await this.presences.clearRoom(tx, roomId);
      }
      return { ok: true };
    });
  }
}
