import { Inject, Injectable } from '@nestjs/common';
import { ConflictError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { StudyDays } from '../../progress';
import { roomEndsAt } from '../domain/room-schedule';
import type { StudyMinutesResult } from '../dtos/room.dto';
import {
  ROOM_PRESENCE_REPOSITORY,
  type RoomPresenceRepository,
} from '../interfaces/room-presence.repository';
import { ROOM_REPOSITORY, type RoomRepository } from '../interfaces/room.repository';

@Injectable()
export class RecordRoomMinutesUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepository,
    @Inject(ROOM_PRESENCE_REPOSITORY) private readonly presences: RoomPresenceRepository,
    @Inject(StudyDays) private readonly studyDays: StudyDays,
  ) {}

  execute(userId: string, roomId: string): Promise<StudyMinutesResult> {
    return this.database.transaction(async (tx) => {
      const now = this.clock.now();
      const mine = await this.presences.findByUser(tx, userId);
      const room = mine?.roomId === roomId ? await this.rooms.find(tx, roomId) : null;
      if (!mine || !room) throw new ConflictError('not_in_room', 'You are not in this room');
      const until = Math.min(
        now.getTime(),
        roomEndsAt(room.startsAt, productRules.roomLiveMinutes).getTime(),
      );
      const elapsedMs = until - mine.joinedAt.getTime();
      const enough = elapsedMs >= productRules.roomStreakSeconds * 1000;
      if (enough && (await this.presences.markCounted(tx, userId, roomId))) {
        const outcome = await this.studyDays.record(tx, userId, {
          kind: 'room',
          occurredAt: now,
          activeSeconds: Math.floor(elapsedMs / 1000),
        });
        return { streakCounted: true, streakDays: outcome.streakDays };
      }
      const current = await this.presences.findByUser(tx, userId);
      const streak = await this.studyDays.streak(tx, userId, now);
      return { streakCounted: current?.streakCounted ?? false, streakDays: streak.current };
    });
  }
}
