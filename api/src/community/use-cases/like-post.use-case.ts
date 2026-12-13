import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { DatabaseService } from '../../database/database.service';
import { postVisibility } from '../domain/visibility';
import type { LikeResult } from '../dtos/post.dto';
import { POST_REPOSITORY, type PostRepository } from '../interfaces/post.repository';
import { Moderation } from '../moderation';

@Injectable()
export class LikePostUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(POST_REPOSITORY) private readonly posts: PostRepository,
    @Inject(Moderation) private readonly moderation: Moderation,
  ) {}

  execute(userId: string, postId: string): Promise<LikeResult> {
    return this.database.transaction(async (tx) => {
      const record = await this.posts.find(tx, userId, postId);
      const hidden = await this.moderation.hiddenFor(tx, userId);
      if (!record || postVisibility(record, hidden) !== 'visible') {
        throw new NotFoundError('Post not found', 'post_not_found');
      }
      await this.posts.toggleLike(tx, postId, userId);
      const after = await this.posts.find(tx, userId, postId);
      if (!after) throw new NotFoundError('Post not found', 'post_not_found');
      return { liked: after.likedByViewer, likes: after.likes };
    });
  }
}
