import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { DatabaseService } from '../../database/database.service';
import { isReplyVisible, postVisibility } from '../domain/visibility';
import type { LikeResult } from '../dtos/post.dto';
import { POST_REPOSITORY, type PostRepository } from '../interfaces/post.repository';
import { REPLY_REPOSITORY, type ReplyRepository } from '../interfaces/reply.repository';
import { Moderation } from '../moderation';

@Injectable()
export class LikeReplyUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(POST_REPOSITORY) private readonly posts: PostRepository,
    @Inject(REPLY_REPOSITORY) private readonly replies: ReplyRepository,
    @Inject(Moderation) private readonly moderation: Moderation,
  ) {}

  execute(userId: string, postId: string, replyId: string): Promise<LikeResult> {
    return this.database.transaction(async (tx) => {
      const post = await this.posts.find(tx, userId, postId);
      const record = await this.replies.find(tx, userId, postId, replyId);
      const hidden = await this.moderation.hiddenFor(tx, userId);
      const reachable =
        post !== null &&
        record !== null &&
        postVisibility(post, hidden) === 'visible' &&
        isReplyVisible(record, hidden);
      if (!reachable) throw new NotFoundError('Reply not found', 'reply_not_found');
      await this.replies.toggleLike(tx, replyId, userId);
      const after = await this.replies.find(tx, userId, postId, replyId);
      if (!after) throw new NotFoundError('Reply not found', 'reply_not_found');
      return { liked: after.likedByViewer, likes: after.likes };
    });
  }
}
