import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import type { RoomDetail } from '../dtos/room.dto';
import { RoomAccess } from '../room-access';
import { RoomViews } from '../room-views';

@Injectable()
export class GetRoomUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(RoomAccess) private readonly access: RoomAccess,
    @Inject(RoomViews) private readonly views: RoomViews,
  ) {}

  execute(userId: string, roomId: string): Promise<RoomDetail> {
    return this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const room = await this.access.require(tx, userId, roomId, now);
      return this.views.detail(tx, userId, room, now);
    });
  }
}
