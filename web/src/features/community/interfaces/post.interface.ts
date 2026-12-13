import type { StickerId } from '@/features/album';

export type PostTag = string;
export type CareerId = string;

export interface Author {
  id: string;
  name: string;
  isMentor: boolean;
  isMe: boolean;
  careerId: CareerId | null;
  avatarUrl: string | null;
}

export interface Post {
  id: string;
  author: Author;
  text: string;
  tag: PostTag;
  sticker: StickerId | null;
  createdAt: string;
  likes: number;
  liked: boolean;
  replyCount: number;
}

export interface Reply {
  id: string;
  author: Author;
  text: string;
  createdAt: string;
  likes: number;
  liked: boolean;
}

export type PostDetail =
  | { visibility: 'visible'; post: Post; replies: Reply[] }
  | { visibility: 'removed'; replies: Reply[] }
  | { visibility: 'hidden' };

export interface NewPostInput {
  text: string;
  tag: PostTag;
}

export interface LikeResult {
  liked: boolean;
  likes: number;
}
