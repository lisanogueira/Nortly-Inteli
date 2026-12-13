import type { Tx } from '../../database/tx';

export type NotificationKind = 'streak' | 'community' | 'room' | 'stage' | 'mentorship';

export interface NotificationRow {
  id: string;
  userId: string;
  actorId: string | null;
  kind: NotificationKind;
  title: string;
  body: string;
  dedupeKey: string;
  createdAt: Date;
  readAt: Date | null;
  pushedAt: Date | null;
}

export interface NotificationRepository {
  insertIfAbsent(tx: Tx, row: Omit<NotificationRow, 'readAt' | 'pushedAt'>): Promise<boolean>;
  lockPushQuota(tx: Tx, userId: string): Promise<void>;
  markPushed(tx: Tx, id: string, at: Date): Promise<void>;
  countPushedBetween(tx: Tx, userId: string, start: Date, end: Date): Promise<number>;
  list(tx: Tx, userId: string, limit: number): Promise<NotificationRow[]>;
  markRead(tx: Tx, userId: string, id: string, at: Date): Promise<boolean>;
  countUnread(tx: Tx, userId: string): Promise<number>;
  deleteByActor(tx: Tx, actorId: string): Promise<void>;
}

export const NOTIFICATION_REPOSITORY = Symbol('NOTIFICATION_REPOSITORY');
