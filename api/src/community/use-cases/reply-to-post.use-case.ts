import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import type { Tx } from '../../database/tx';
import { Notifier, type PushMessage } from '../../notifications';
import { Authors } from '../authors';
import { excerpt } from '../domain/excerpt';
import { toReplyView } from '../domain/post-view';
import { postVisibility } from '../domain/visibility';
import type { Reply, ReplyBody } from '../dtos/post.dto';
import { POST_REPOSITORY, type PostRepository } from '../interfaces/post.repository';
import { REPLY_REPOSITORY, type ReplyRepository } from '../interfaces/reply.repository';
import { Moderation } from '../moderation';

@Injectable()
export class ReplyToPostUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(POST_REPOSITORY) private readonly posts: PostRepository,
    @Inject(REPLY_REPOSITORY) private readonly replies: ReplyRepository,
    @Inject(Authors) private readonly authors: Authors,
    @Inject(Notifier) private readonly notifier: Notifier,
    @Inject(Moderation) private readonly moderation: Moderation,
  ) {}

  async execute(userId: string, postId: string, body: ReplyBody): Promise<Reply> {
    const text = body.text.trim();
    if (text.length === 0 || text.length > productRules.postMaxLength) {
      throw new UnprocessableError('invalid_reply', 'The reply must have 1 to 1000 characters');
    }
    const { reply, message } = await this.database.transaction(async (tx) => {
      const post = await this.posts.find(tx, userId, postId);
      const hidden = await this.moderation.hiddenFor(tx, userId);
      if (!post || postVisibility(post, hidden) !== 'visible') {
        throw new NotFoundError('Post not found', 'post_not_found');
      }
      const now = this.clock.now();
      const id = newId();
      await this.replies.create(tx, { id, postId, authorId: userId, text, createdAt: now });
      const created = await this.replies.find(tx, userId, postId, id);
      const author = (await this.authors.viewsFor(tx, userId, [userId])).get(userId);
      if (!created || !author) throw new NotFoundError('Reply not found', 'reply_not_found');
      const message: PushMessage | null =
        post.authorId === userId || (await this.moderation.hasBlocked(tx, post.authorId, userId))
          ? null
          : await this.notifyAuthor(tx, post.authorId, userId, id, text, now);
      return { reply: toReplyView(created, author), message };
    });
    await this.notifier.deliver(message);
    return reply;
  }

  private async notifyAuthor(
    tx: Tx,
    postAuthorId: string,
    replierId: string,
    replyId: string,
    text: string,
    at: Date,
  ): Promise<PushMessage | null> {
    const seen = await this.authors.viewsFor(tx, postAuthorId, [replierId]);
    const name = seen.get(replierId)?.name;
    if (!name) return null;
    return this.notifier.notify(tx, {
      userId: postAuthorId,
      kind: 'community',
      preference: 'communityReplies',
      title: `${name} respondeu sua conversa`,
      body: `“${excerpt(text, productRules.excerptLength)}”`,
      dedupeKey: `reply:${replyId}`,
      actorId: replierId,
      at,
    });
  }
}
