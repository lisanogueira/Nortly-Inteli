import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { Authors } from '../authors';
import { toPostView } from '../domain/post-view';
import type { Post, PostBody } from '../dtos/post.dto';
import { POST_REPOSITORY, type PostRepository } from '../interfaces/post.repository';
import { PostPublisher } from '../post-publisher';

@Injectable()
export class PublishPostUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(PostPublisher) private readonly publisher: PostPublisher,
    @Inject(POST_REPOSITORY) private readonly posts: PostRepository,
    @Inject(Authors) private readonly authors: Authors,
  ) {}

  execute(userId: string, body: PostBody): Promise<Post> {
    return this.database.transaction(async (tx) => {
      const id = await this.publisher.publish(
        tx,
        userId,
        { text: body.text, tag: body.tag, stickerId: null },
        this.clock.now(),
      );
      const record = await this.posts.find(tx, userId, id);
      const author = (await this.authors.viewsFor(tx, userId, [userId])).get(userId);
      if (!record || !author) throw new NotFoundError('Post not found', 'post_not_found');
      return toPostView(record, author, 0);
    });
  }
}
