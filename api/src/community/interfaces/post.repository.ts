import type { Tx } from '../../database/tx';

export interface PostRecord {
  id: string;
  authorId: string;
  text: string;
  tag: string;
  stickerId: string | null;
  createdAt: Date;
  removed: boolean;
  likes: number;
  likedByViewer: boolean;
}

export interface NewPostRow {
  id: string;
  authorId: string;
  text: string;
  tag: string;
  stickerId: string | null;
  createdAt: Date;
}

export interface FeedExclusion {
  authorIds: readonly string[];
  postIds: readonly string[];
}

export interface PostRepository {
  create(tx: Tx, post: NewPostRow): Promise<void>;
  feed(tx: Tx, viewerId: string, limit: number, exclude: FeedExclusion): Promise<PostRecord[]>;
  find(tx: Tx, viewerId: string, postId: string): Promise<PostRecord | null>;
  existsByAuthor(tx: Tx, authorId: string): Promise<boolean>;
  toggleLike(tx: Tx, postId: string, userId: string): Promise<void>;
  removeByAuthor(tx: Tx, authorId: string, at: Date): Promise<void>;
  deleteLikesBy(tx: Tx, userId: string): Promise<void>;
}

export const POST_REPOSITORY = Symbol('POST_REPOSITORY');
