import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import { BLOCK_REPOSITORY, type BlockRepository } from './interfaces/block.repository';
import { POST_REPOSITORY, type PostRepository } from './interfaces/post.repository';
import { REPLY_REPOSITORY, type ReplyRepository } from './interfaces/reply.repository';
import { REPORT_REPOSITORY, type ReportRepository } from './interfaces/report.repository';

@Injectable()
export class CommunityEraser {
  constructor(
    @Inject(POST_REPOSITORY) private readonly posts: PostRepository,
    @Inject(REPLY_REPOSITORY) private readonly replies: ReplyRepository,
    @Inject(REPORT_REPOSITORY) private readonly reports: ReportRepository,
    @Inject(BLOCK_REPOSITORY) private readonly blocks: BlockRepository,
  ) {}

  async eraseMember(tx: Tx, userId: string, at: Date): Promise<void> {
    await this.posts.removeByAuthor(tx, userId, at);
    await this.replies.deleteByAuthor(tx, userId);
    await this.posts.deleteLikesBy(tx, userId);
    await this.replies.deleteLikesBy(tx, userId);
    await this.reports.deleteByReporter(tx, userId);
    await this.blocks.deleteInvolving(tx, userId);
  }
}
