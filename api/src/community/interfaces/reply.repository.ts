import type { Tx } from '../../database/tx';

export interface ReplyRecord {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: Date;
  likes: number;
  likedByViewer: boolean;
}

export interface NewReplyRow {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: Date;
}

export interface ReplyRepository {
  create(tx: Tx, reply: NewReplyRow): Promise<void>;
  listByPosts(tx: Tx, viewerId: string, postIds: readonly string[]): Promise<ReplyRecord[]>;
  find(tx: Tx, viewerId: string, postId: string, replyId: string): Promise<ReplyRecord | null>;
  countByAuthors(tx: Tx, authorIds: readonly string[]): Promise<Map<string, number>>;
  toggleLike(tx: Tx, replyId: string, userId: string): Promise<void>;
  deleteByAuthor(tx: Tx, authorId: string): Promise<void>;
  deleteLikesBy(tx: Tx, userId: string): Promise<void>;
}

export const REPLY_REPOSITORY = Symbol('REPLY_REPOSITORY');
