import type { Tx } from '../../database/tx';

export type NoticeStatus = 'draft' | 'published' | 'retired';

export interface GlobalNoticeRecord {
  id: string;
  title: string;
  text: string;
  status: NoticeStatus;
  version: number;
  createdBy: string;
  createdAt: Date;
  publishedAt: Date | null;
  retiredAt: Date | null;
}

export interface NewGlobalNotice {
  id: string;
  title: string;
  text: string;
  createdBy: string;
  createdAt: Date;
}

export interface GlobalNoticeChange {
  id: string;
  expectedVersion: number;
  expectedStatus: NoticeStatus;
  title?: string | undefined;
  text?: string | undefined;
  status?: NoticeStatus | undefined;
  publishedAt?: Date | undefined;
  retiredAt?: Date | undefined;
}

export interface GlobalNoticeRepository {
  lock(tx: Tx): Promise<void>;
  insert(tx: Tx, notice: NewGlobalNotice): Promise<GlobalNoticeRecord>;
  findById(tx: Tx, id: string): Promise<GlobalNoticeRecord | null>;
  findPublished(tx: Tx): Promise<GlobalNoticeRecord | null>;
  list(tx: Tx): Promise<GlobalNoticeRecord[]>;
  changeIfCurrent(tx: Tx, change: GlobalNoticeChange): Promise<boolean>;
}

export const GLOBAL_NOTICE_REPOSITORY = Symbol('GLOBAL_NOTICE_REPOSITORY');
