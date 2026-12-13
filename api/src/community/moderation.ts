import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import { BLOCK_REPOSITORY, type BlockRepository } from './interfaces/block.repository';
import { REPORT_REPOSITORY, type ReportRepository } from './interfaces/report.repository';

export interface HiddenContent {
  blockedUserIds: ReadonlySet<string>;
  posts: ReadonlySet<string>;
  replies: ReadonlySet<string>;
  rooms: ReadonlySet<string>;
}

@Injectable()
export class Moderation {
  constructor(
    @Inject(BLOCK_REPOSITORY) private readonly blocks: BlockRepository,
    @Inject(REPORT_REPOSITORY) private readonly reports: ReportRepository,
  ) {}

  async hiddenFor(tx: Tx, viewerId: string): Promise<HiddenContent> {
    const blocked = await this.blocks.blockedBy(tx, viewerId);
    const reported = await this.reports.reportedBy(tx, viewerId);
    const idsOf = (type: string) =>
      new Set(reported.filter((report) => report.targetType === type).map((r) => r.targetId));
    return {
      blockedUserIds: new Set(blocked),
      posts: idsOf('post'),
      replies: idsOf('reply'),
      rooms: idsOf('room'),
    };
  }

  blockedBy(tx: Tx, viewerId: string): Promise<string[]> {
    return this.blocks.blockedBy(tx, viewerId);
  }

  async hasBlocked(tx: Tx, blockerId: string, blockedId: string): Promise<boolean> {
    return (await this.blocks.blockedBy(tx, blockerId)).includes(blockedId);
  }

  unblock(tx: Tx, viewerId: string, personId: string): Promise<boolean> {
    return this.blocks.remove(tx, viewerId, personId);
  }
}
