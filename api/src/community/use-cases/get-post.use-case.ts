import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { DatabaseService } from '../../database/database.service';
import { Authors } from '../authors';
import { toPostView, toReplyView } from '../domain/post-view';
import { isReplyVisible, postVisibility } from '../domain/visibility';
import type { PostDetail } from '../dtos/post.dto';
import { POST_REPOSITORY, type PostRepository } from '../interfaces/post.repository';
import { REPLY_REPOSITORY, type ReplyRepository } from '../interfaces/reply.repository';
import { Moderation } from '../moderation';

@Injectable()
export class GetPostUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(POST_REPOSITORY) private readonly posts: PostRepository,
    @Inject(REPLY_REPOSITORY) private readonly replies: ReplyRepository,
    @Inject(Authors) private readonly authors: Authors,
    @Inject(Moderation) private readonly moderation: Moderation,
  ) {}

  execute(userId: string, postId: string): Promise<PostDetail> {
    return this.database.transaction(async (tx) => {
      const record = await this.posts.find(tx, userId, postId);
      if (!record) throw new NotFoundError('Post not found', 'post_not_found');
      const hidden = await this.moderation.hiddenFor(tx, userId);
      const visibility = postVisibility(record, hidden);
      if (visibility === 'hidden') return { visibility: 'hidden' };
      const replyRecords = (await this.replies.listByPosts(tx, userId, [postId])).filter((reply) =>
        isReplyVisible(reply, hidden),
      );
      const views = await this.authors.viewsFor(tx, userId, [
        record.authorId,
        ...replyRecords.map((reply) => reply.authorId),
      ]);
      const replies = replyRecords.flatMap((reply) => {
        const author = views.get(reply.authorId);
        return author ? [toReplyView(reply, author)] : [];
      });
      const author = views.get(record.authorId);
      if (visibility === 'removed' || !author) return { visibility: 'removed', replies };
      return { visibility: 'visible', post: toPostView(record, author, replies.length), replies };
    });
  }
}
