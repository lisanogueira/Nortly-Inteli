import type {
  NewReplyRow,
  ReplyRecord,
  ReplyRepository,
} from '../../src/community/interfaces/reply.repository';

interface StoredReply extends NewReplyRow {
  likedBy: Set<string>;
}

export class FakeReplyRepository implements ReplyRepository {
  readonly replies: StoredReply[] = [];
  readonly closedAuthors = new Set<string>();

  create(_tx: unknown, reply: NewReplyRow): Promise<void> {
    this.replies.push({ ...reply, likedBy: new Set() });
    return Promise.resolve();
  }

  listByPosts(_tx: unknown, viewerId: string, postIds: readonly string[]): Promise<ReplyRecord[]> {
    return Promise.resolve(
      this.replies
        .filter(
          (reply) => postIds.includes(reply.postId) && !this.closedAuthors.has(reply.authorId),
        )
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
        .map((reply) => this.record(reply, viewerId)),
    );
  }

  find(
    _tx: unknown,
    viewerId: string,
    postId: string,
    replyId: string,
  ): Promise<ReplyRecord | null> {
    const reply = this.replies.find((item) => item.id === replyId && item.postId === postId);
    return Promise.resolve(reply ? this.record(reply, viewerId) : null);
  }

  countByAuthors(_tx: unknown, authorIds: readonly string[]): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    for (const reply of this.replies) {
      if (authorIds.includes(reply.authorId)) {
        counts.set(reply.authorId, (counts.get(reply.authorId) ?? 0) + 1);
      }
    }
    return Promise.resolve(counts);
  }

  toggleLike(_tx: unknown, replyId: string, userId: string): Promise<void> {
    const reply = this.replies.find((item) => item.id === replyId);
    if (!reply) return Promise.resolve();
    if (reply.likedBy.has(userId)) reply.likedBy.delete(userId);
    else reply.likedBy.add(userId);
    return Promise.resolve();
  }

  deleteByAuthor(_tx: unknown, authorId: string): Promise<void> {
    for (let index = this.replies.length - 1; index >= 0; index -= 1) {
      if (this.replies[index]?.authorId === authorId) this.replies.splice(index, 1);
    }
    return Promise.resolve();
  }

  deleteLikesBy(_tx: unknown, userId: string): Promise<void> {
    for (const reply of this.replies) reply.likedBy.delete(userId);
    return Promise.resolve();
  }

  private record(reply: StoredReply, viewerId: string): ReplyRecord {
    return {
      id: reply.id,
      postId: reply.postId,
      authorId: reply.authorId,
      text: reply.text,
      createdAt: reply.createdAt,
      likes: reply.likedBy.size,
      likedByViewer: reply.likedBy.has(viewerId),
    };
  }
}
