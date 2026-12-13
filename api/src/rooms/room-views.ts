import { Inject, Injectable } from '@nestjs/common';
import { Authors, Moderation, type AuthorView } from '../community';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { focusEndsAt, listStatus, roomLabel, roomPhase } from './domain/room-schedule';
import type { RoomDetailView, RoomSummaryView } from './domain/room-view';
import {
  ROOM_PRESENCE_REPOSITORY,
  type RoomPresenceRecord,
  type RoomPresenceRepository,
} from './interfaces/room-presence.repository';
import {
  ROOM_REMINDER_REPOSITORY,
  type RoomReminderRepository,
} from './interfaces/room-reminder.repository';
import type { RoomRecord } from './interfaces/room.repository';

const millisecondsPerMinute = 60_000;

interface RoomContext {
  viewerId: string;
  now: Date;
  presences: Map<string, RoomPresenceRecord[]>;
  reminders: Map<string, string[]>;
  authors: Map<string, AuthorView>;
  blocked: ReadonlySet<string>;
}

@Injectable()
export class RoomViews {
  constructor(
    @Inject(Authors) private readonly authors: Authors,
    @Inject(Moderation) private readonly moderation: Moderation,
    @Inject(ROOM_PRESENCE_REPOSITORY) private readonly presences: RoomPresenceRepository,
    @Inject(ROOM_REMINDER_REPOSITORY) private readonly reminders: RoomReminderRepository,
  ) {}

  async summaries(
    tx: Tx,
    viewerId: string,
    rooms: readonly RoomRecord[],
    now: Date,
  ): Promise<RoomSummaryView[]> {
    const context = await this.context(tx, viewerId, rooms, now);
    return rooms.map((room) => this.summary(room, context));
  }

  async detail(tx: Tx, viewerId: string, room: RoomRecord, now: Date): Promise<RoomDetailView> {
    const context = await this.context(tx, viewerId, [room], now);
    const summary = this.summary(room, context);
    const present = context.presences.get(room.id) ?? [];
    const mine = present.find((presence) => presence.userId === viewerId);
    return {
      id: room.id,
      name: room.name,
      careerId: room.careerId,
      time: summary.time,
      day: summary.day,
      focusMinutes: room.focusMinutes,
      capacity: room.capacity,
      status: room.cancelledAt ? 'cancelled' : summary.status,
      creatorName: context.authors.get(room.creatorId)?.name ?? '',
      isCreator: room.creatorId === viewerId,
      participants: present.flatMap((presence) => {
        const author = context.authors.get(presence.userId);
        if (!author || context.blocked.has(presence.userId)) return [];
        return [
          {
            id: author.id,
            name: author.name,
            avatarUrl: author.avatarUrl,
            isMentor: author.isMentor,
            isMe: author.isMe,
            minutes: Math.max(
              0,
              Math.floor((now.getTime() - presence.joinedAt.getTime()) / millisecondsPerMinute),
            ),
          },
        ];
      }),
      interested: this.interestedOf(room.id, context).flatMap((userId) => {
        const author = context.authors.get(userId);
        return author ? [{ id: author.id, name: author.name }] : [];
      }),
      reminded: summary.reminded,
      focusEndsAt: focusEndsAt(
        room.startsAt,
        room.focusMinutes,
        now,
        productRules.roomLiveMinutes,
      ).toISOString(),
      streakMinutes: productRules.roomStreakSeconds / 60,
      session: mine
        ? { joinedAt: mine.joinedAt.toISOString(), streakCounted: mine.streakCounted }
        : null,
    };
  }

  private summary(room: RoomRecord, context: RoomContext): RoomSummaryView {
    const present = context.presences.get(room.id) ?? [];
    const joined = present.some((presence) => presence.userId === context.viewerId);
    const label = roomLabel(room.startsAt, context.now);
    const phase = roomPhase(room.startsAt, context.now, productRules.roomLiveMinutes);
    const interested = this.interestedOf(room.id, context);
    return {
      id: room.id,
      name: room.name,
      careerId: room.careerId,
      time: label.time,
      day: label.day,
      slot: label.slot,
      focusMinutes: room.focusMinutes,
      status: listStatus(phase, present.length, room.capacity, joined),
      studyingCount: present.length,
      interestedCount: interested.length,
      reminded: (context.reminders.get(room.id) ?? []).includes(context.viewerId),
      joined,
      capacity: room.capacity,
    };
  }

  private interestedOf(roomId: string, context: RoomContext): string[] {
    return (context.reminders.get(roomId) ?? []).filter(
      (userId) => !context.blocked.has(userId) && context.authors.has(userId),
    );
  }

  private async context(
    tx: Tx,
    viewerId: string,
    rooms: readonly RoomRecord[],
    now: Date,
  ): Promise<RoomContext> {
    const roomIds = rooms.map((room) => room.id);
    const hidden = await this.moderation.hiddenFor(tx, viewerId);
    const presenceRows = await this.presences.listByRooms(tx, roomIds);
    const reminderRows = await this.reminders.listByRooms(tx, roomIds);
    const authors = await this.authors.viewsFor(tx, viewerId, [
      ...rooms.map((room) => room.creatorId),
      ...presenceRows.map((presence) => presence.userId),
      ...reminderRows.map((reminder) => reminder.userId),
    ]);
    return {
      viewerId,
      now,
      presences: group(presenceRows, (row) => row.roomId),
      reminders: new Map(
        [...group(reminderRows, (row) => row.roomId)].map(([roomId, rows]) => [
          roomId,
          rows.map((row) => row.userId),
        ]),
      ),
      authors,
      blocked: hidden.blockedUserIds,
    };
  }
}

function group<T>(rows: readonly T[], key: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), row]);
  return groups;
}
