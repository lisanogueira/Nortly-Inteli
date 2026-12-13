export interface AuthorFacts {
  id: string;
  name: string;
  isMentor: boolean;
  isMe: boolean;
  careerId: string | null;
  avatarUrl: string | null;
}

export interface PostFacts {
  id: string;
  text: string;
  tag: string;
  stickerId: string | null;
  createdAt: Date;
  likes: number;
  likedByViewer: boolean;
}

export interface ReplyFacts {
  id: string;
  text: string;
  createdAt: Date;
  likes: number;
  likedByViewer: boolean;
}

export interface PostView {
  id: string;
  author: AuthorFacts;
  text: string;
  tag: string;
  sticker: string | null;
  createdAt: string;
  likes: number;
  liked: boolean;
  replyCount: number;
}

export interface ReplyView {
  id: string;
  author: AuthorFacts;
  text: string;
  createdAt: string;
  likes: number;
  liked: boolean;
}

export function toPostView(post: PostFacts, author: AuthorFacts, replyCount: number): PostView {
  return {
    id: post.id,
    author,
    text: post.text,
    tag: post.tag,
    sticker: post.stickerId,
    createdAt: post.createdAt.toISOString(),
    likes: post.likes,
    liked: post.likedByViewer,
    replyCount,
  };
}

export function toReplyView(reply: ReplyFacts, author: AuthorFacts): ReplyView {
  return {
    id: reply.id,
    author,
    text: reply.text,
    createdAt: reply.createdAt.toISOString(),
    likes: reply.likes,
    liked: reply.likedByViewer,
  };
}
