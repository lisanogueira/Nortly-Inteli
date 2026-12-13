import { Inject, Injectable } from '@nestjs/common';
import { AppError, ConflictError, NotFoundError } from '../common/app-error';
import { newId } from '../common/ids';
import type { Tx } from '../database/tx';
import {
  GLOBAL_NOTICE_REPOSITORY,
  type GlobalNoticeChange,
  type GlobalNoticeRecord,
  type GlobalNoticeRepository,
  type NoticeStatus,
} from './interfaces/global-notice.repository';

export interface NoticeCreation {
  title: string;
  text: string;
  actorId: string;
}

export interface NoticeEdit {
  title?: string | undefined;
  text?: string | undefined;
  expectedVersion: number;
}

export interface NoticePublication {
  notice: GlobalNoticeRecord;
  retired: GlobalNoticeRecord | null;
}

export interface NoticeChangeOutcome {
  before: GlobalNoticeRecord;
  after: GlobalNoticeRecord;
}

function notFound(): NotFoundError {
  return new NotFoundError('Notice not found', 'notice_not_found');
}

function stale(current: GlobalNoticeRecord): AppError {
  return new AppError(409, 'stale_version', 'The notice changed since it was loaded', {
    currentVersion: current.version,
    status: current.status,
  });
}

@Injectable()
export class GlobalNotices {
  constructor(@Inject(GLOBAL_NOTICE_REPOSITORY) private readonly notices: GlobalNoticeRepository) {}

  create(tx: Tx, input: NoticeCreation, at: Date): Promise<GlobalNoticeRecord> {
    return this.notices.insert(tx, {
      id: newId(),
      title: input.title,
      text: input.text,
      createdBy: input.actorId,
      createdAt: at,
    });
  }

  list(tx: Tx): Promise<GlobalNoticeRecord[]> {
    return this.notices.list(tx);
  }

  findPublished(tx: Tx): Promise<GlobalNoticeRecord | null> {
    return this.notices.findPublished(tx);
  }

  async update(tx: Tx, noticeId: string, input: NoticeEdit): Promise<NoticeChangeOutcome> {
    await this.notices.lock(tx);
    const before = await this.current(tx, noticeId, input.expectedVersion, 'draft');
    await this.apply(tx, before, {
      expectedStatus: 'draft',
      title: input.title,
      text: input.text,
    });
    return { before, after: await this.reload(tx, noticeId) };
  }

  async publish(
    tx: Tx,
    noticeId: string,
    expectedVersion: number,
    at: Date,
  ): Promise<NoticePublication> {
    await this.notices.lock(tx);
    const before = await this.current(tx, noticeId, expectedVersion, 'draft');
    const previous = await this.notices.findPublished(tx);
    if (previous) {
      await this.apply(tx, previous, {
        expectedStatus: 'published',
        status: 'retired',
        retiredAt: at,
      });
    }
    await this.apply(tx, before, { expectedStatus: 'draft', status: 'published', publishedAt: at });
    const retired = previous ? await this.reload(tx, previous.id) : null;
    return { notice: await this.reload(tx, noticeId), retired };
  }

  async retire(
    tx: Tx,
    noticeId: string,
    expectedVersion: number,
    at: Date,
  ): Promise<NoticeChangeOutcome> {
    await this.notices.lock(tx);
    const before = await this.current(tx, noticeId, expectedVersion, 'published');
    await this.apply(tx, before, { expectedStatus: 'published', status: 'retired', retiredAt: at });
    return { before, after: await this.reload(tx, noticeId) };
  }

  private async current(
    tx: Tx,
    noticeId: string,
    expectedVersion: number,
    requiredStatus: NoticeStatus,
  ): Promise<GlobalNoticeRecord> {
    const notice = await this.notices.findById(tx, noticeId);
    if (!notice) throw notFound();
    if (notice.version !== expectedVersion) throw stale(notice);
    if (notice.status !== requiredStatus) {
      throw new ConflictError(
        requiredStatus === 'draft' ? 'notice_not_draft' : 'notice_not_published',
        `Only a ${requiredStatus} notice can take this action`,
      );
    }
    return notice;
  }

  private async apply(
    tx: Tx,
    notice: GlobalNoticeRecord,
    change: Omit<GlobalNoticeChange, 'id' | 'expectedVersion'>,
  ): Promise<void> {
    const changed = await this.notices.changeIfCurrent(tx, {
      id: notice.id,
      expectedVersion: notice.version,
      ...change,
    });
    if (!changed) throw stale((await this.notices.findById(tx, notice.id)) ?? notice);
  }

  private async reload(tx: Tx, noticeId: string): Promise<GlobalNoticeRecord> {
    const notice = await this.notices.findById(tx, noticeId);
    if (!notice) throw notFound();
    return notice;
  }
}
