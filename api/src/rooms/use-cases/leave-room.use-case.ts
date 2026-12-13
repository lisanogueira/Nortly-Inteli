import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import type { Ok } from '../dtos/room.dto';
import {
  ROOM_PRESENCE_REPOSITORY,
  type RoomPresenceRepository,
} from '../interfaces/room-presence.repository';

@Injectable()
export class LeaveRoomUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(ROOM_PRESENCE_REPOSITORY) private readonly presences: RoomPresenceRepository,
  ) {}

  execute(userId: string, roomId: string): Promise<Ok> {
    return this.database.transaction(async (tx) => {
      await this.presences.leave(tx, userId, roomId);
      return { ok: true };
    });
  }
}
