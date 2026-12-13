export interface HiddenFacts {
  blockedUserIds: ReadonlySet<string>;
  posts: ReadonlySet<string>;
  replies: ReadonlySet<string>;
}

export type PostVisibility = 'visible' | 'removed' | 'hidden';

export function postVisibility(
  post: { id: string; authorId: string; removed: boolean },
  hidden: HiddenFacts,
): PostVisibility {
  if (hidden.blockedUserIds.has(post.authorId) || hidden.posts.has(post.id)) return 'hidden';
  return post.removed ? 'removed' : 'visible';
}

export function isReplyVisible(
  reply: { id: string; authorId: string },
  hidden: HiddenFacts,
): boolean {
  return !hidden.blockedUserIds.has(reply.authorId) && !hidden.replies.has(reply.id);
}
