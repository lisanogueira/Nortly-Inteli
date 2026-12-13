import { Inject, Injectable } from '@nestjs/common';
import { UnprocessableError } from '../common/app-error';
import { newId } from '../common/ids';
import { productRules } from '../config/product-rules';
import { CONTENT_REPOSITORY, type ContentRepository } from '../content';
import type { Tx } from '../database/tx';
import { allowedTags } from './domain/post-tags';
import { POST_REPOSITORY, type PostRepository } from './interfaces/post.repository';

export interface NewPost {
  text: string;
  tag: string;
  stickerId: string | null;
}

@Injectable()
export class PostPublisher {
  constructor(
    @Inject(POST_REPOSITORY) private readonly posts: PostRepository,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
  ) {}

  async publish(tx: Tx, authorId: string, post: NewPost, at: Date): Promise<string> {
    const text = post.text.trim();
    if (text.length === 0 || text.length > productRules.postMaxLength) {
      throw new UnprocessableError('invalid_post', 'The post must have 1 to 1000 characters');
    }
    const careers = await this.content.listCareers(tx);
    const tags = allowedTags(careers.filter((career) => career.published).map((c) => c.id));
    if (!tags.has(post.tag)) throw new UnprocessableError('invalid_post', 'Unknown post tag');
    const id = newId();
    await this.posts.create(tx, {
      id,
      authorId,
      text,
      tag: post.tag,
      stickerId: post.stickerId,
      createdAt: at,
    });
    return id;
  }

  hasPublished(tx: Tx, userId: string): Promise<boolean> {
    return this.posts.existsByAuthor(tx, userId);
  }
}
