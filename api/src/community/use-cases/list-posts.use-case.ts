import { Inject, Injectable } from '@nestjs/common';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { Authors } from '../authors';
import { toPostView } from '../domain/post-view';
import { isReplyVisible } from '../domain/visibility';
import type { PostList } from '../dtos/post.dto';
import { POST_REPOSITORY, type PostRepository } from '../interfaces/post.repository';
import { REPLY_REPOSITORY, type ReplyRepository } from '../interfaces/reply.repository';
import { Moderation } from '../moderation';

@Injectable()
export class ListPostsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(POST_REPOSITORY) private readonly posts: PostRepository,
    @Inject(REPLY_REPOSITORY) private readonly replies: ReplyRepository,
    @Inject(Authors) private readonly authors: Authors,
    @Inject(Moderation) private readonly moderation: Moderation,
  ) {}

  execute(userId: string): Promise<PostList> {
    return this.database.transaction(async (tx) => {
      const hidden = await this.moderation.hiddenFor(tx, userId);
      const records = await this.posts.feed(tx, userId, productRules.feedLimit, {
        authorIds: [...hidden.blockedUserIds],
        postIds: [...hidden.posts],
      });
      const replies = (
        await this.replies.listByPosts(
          tx,
          userId,
          records.map((record) => record.id),
        )
      ).filter((reply) => isReplyVisible(reply, hidden));
      const views = await this.authors.viewsFor(tx, userId, [
        ...records.map((record) => record.authorId),
        ...replies.map((reply) => reply.authorId),
      ]);
      const counts = new Map<string, number>();
      for (const reply of replies) {
        if (views.has(reply.authorId)) {
          counts.set(reply.postId, (counts.get(reply.postId) ?? 0) + 1);
        }
      }
      return {
        posts: records.flatMap((record) => {
          const author = views.get(record.authorId);
          return author ? [toPostView(record, author, counts.get(record.id) ?? 0)] : [];
        }),
      };
    });
  }
}
