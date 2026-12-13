import type {
  FeedExclusion,
  NewPostRow,
  PostRecord,
  PostRepository,
} from '../../src/community/interfaces/post.repository';

interface StoredPost extends NewPostRow {
  removed: boolean;
  likedBy: Set<string>;
}

export class FakePostRepository implements PostRepository {
  readonly posts: StoredPost[] = [];
  readonly closedAuthors = new Set<string>();

  create(_tx: unknown, post: NewPostRow): Promise<void> {
    this.posts.push({ ...post, removed: false, likedBy: new Set() });
    return Promise.resolve();
  }

  feed(
    _tx: unknown,
    viewerId: string,
    limit: number,
    exclude: FeedExclusion,
  ): Promise<PostRecord[]> {
    return Promise.resolve(
      this.posts
        .filter(
          (post) =>
            !post.removed &&
            !this.closedAuthors.has(post.authorId) &&
            !exclude.authorIds.includes(post.authorId) &&
            !exclude.postIds.includes(post.id),
        )
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit)
        .map((post) => this.record(post, viewerId)),
    );
  }

  find(_tx: unknown, viewerId: string, postId: string): Promise<PostRecord | null> {
    const post = this.posts.find((candidate) => candidate.id === postId);
    return Promise.resolve(post ? this.record(post, viewerId) : null);
  }

  existsByAuthor(_tx: unknown, authorId: string): Promise<boolean> {
    return Promise.resolve(this.posts.some((post) => post.authorId === authorId));
  }

  toggleLike(_tx: unknown, postId: string, userId: string): Promise<void> {
    const post = this.posts.find((candidate) => candidate.id === postId);
    if (!post) return Promise.resolve();
    if (post.likedBy.has(userId)) post.likedBy.delete(userId);
    else post.likedBy.add(userId);
    return Promise.resolve();
  }

  removeByAuthor(_tx: unknown, authorId: string): Promise<void> {
    for (const post of this.posts) {
      if (post.authorId === authorId) {
        post.removed = true;
        post.text = '';
      }
    }
    return Promise.resolve();
  }

  deleteLikesBy(_tx: unknown, userId: string): Promise<void> {
    for (const post of this.posts) post.likedBy.delete(userId);
    return Promise.resolve();
  }

  private record(post: StoredPost, viewerId: string): PostRecord {
    return {
      id: post.id,
      authorId: post.authorId,
      text: post.removed ? '' : post.text,
      tag: post.tag,
      stickerId: post.stickerId,
      createdAt: post.createdAt,
      removed: post.removed,
      likes: post.likedBy.size,
      likedByViewer: post.likedBy.has(viewerId),
    };
  }
}
