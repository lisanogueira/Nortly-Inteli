import { Inject, Injectable } from '@nestjs/common';
import { Moderation } from '../community';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { roomLabel, roomPhase } from './domain/room-schedule';
import {
  ROOM_PRESENCE_REPOSITORY,
  type RoomPresenceRepository,
} from './interfaces/room-presence.repository';
import {
  ROOM_REPOSITORY,
  type RoomRecord,
  type RoomRepository,
} from './interfaces/room.repository';

export interface SummaryRoom {
  id: string;
  name: string;
  time: string;
  participants: number;
}

@Injectable()
export class RoomFacts {
  constructor(
    @Inject(ROOM_REPOSITORY) private readonly rooms: RoomRepository,
    @Inject(ROOM_PRESENCE_REPOSITORY) private readonly presences: RoomPresenceRepository,
    @Inject(Moderation) private readonly moderation: Moderation,
  ) {}

  hasJoined(tx: Tx, userId: string): Promise<boolean> {
    return this.presences.hasVisited(tx, userId);
  }

  async pickForSummary(
    tx: Tx,
    viewerId: string,
    careerId: string | null,
    at: Date,
  ): Promise<SummaryRoom | null> {
    const hidden = await this.moderation.hiddenFor(tx, viewerId);
    const windowStart = new Date(at.getTime() - productRules.roomLiveMinutes * 60_000);
    const live = (await this.rooms.listOpen(tx, windowStart)).filter(
      (room) =>
        roomPhase(room.startsAt, at, productRules.roomLiveMinutes) === 'live' &&
        !hidden.rooms.has(room.id) &&
        !hidden.blockedUserIds.has(room.creatorId),
    );
    const presences = await this.presences.listByRooms(
      tx,
      live.map((room) => room.id),
    );
    const counts = new Map<string, number>();
    for (const presence of presences) {
      counts.set(presence.roomId, (counts.get(presence.roomId) ?? 0) + 1);
    }
    const mine = presences.find((presence) => presence.userId === viewerId);
    const chosen =
      live.find((room) => room.id === mine?.roomId) ?? this.bestWithSeat(live, counts, careerId);
    return chosen
      ? {
          id: chosen.id,
          name: chosen.name,
          time: roomLabel(chosen.startsAt, at).time,
          participants: counts.get(chosen.id) ?? 0,
        }
      : null;
  }

  private bestWithSeat(
    live: readonly RoomRecord[],
    counts: ReadonlyMap<string, number>,
    careerId: string | null,
  ): RoomRecord | undefined {
    return live
      .filter((room) => (counts.get(room.id) ?? 0) < room.capacity)
      .sort(
        (a, b) =>
          Number(b.careerId === careerId) - Number(a.careerId === careerId) ||
          (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) ||
          a.startsAt.getTime() - b.startsAt.getTime(),
      )[0];
  }
}
