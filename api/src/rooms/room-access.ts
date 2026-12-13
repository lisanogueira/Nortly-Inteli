import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../common/app-error';
import { Moderation } from '../community';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { roomPhase } from './domain/room-schedule';
import {
  ROOM_REPOSITORY,
  type RoomRecord,
  type RoomRepository,
} from './interfaces/room.repository';

@Injectable()
export class RoomAccess {
  constructor(
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepository,
    @Inject(Moderation) private readonly moderation: Moderation,
  ) {}

  async require(
    tx: Tx,
    viewerId: string,
    roomId: string,
    now: Date,
    lock = false,
  ): Promise<RoomRecord> {
    const room = lock ? await this.rooms.lock(tx, roomId) : await this.rooms.find(tx, roomId);
    const hidden = await this.moderation.hiddenFor(tx, viewerId);
    const reachable =
      room !== null &&
      room.removedAt === null &&
      roomPhase(room.startsAt, now, productRules.roomLiveMinutes) !== 'ended' &&
      !hidden.rooms.has(room.id) &&
      !hidden.blockedUserIds.has(room.creatorId);
    if (!reachable) throw new NotFoundError('Room not found', 'room_not_found');
    return room;
  }
}
