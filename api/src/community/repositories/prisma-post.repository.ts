import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  FeedExclusion,
  NewPostRow,
  PostRecord,
  PostRepository,
} from '../interfaces/post.repository';

function include(viewerId: string) {
  return {
    _count: { select: { likes: true } },
    likes: { where: { userId: viewerId }, select: { userId: true } },
  } as const;
}

interface PostRow {
  id: string;
  authorId: string;
  text: string;
  tag: string;
  stickerId: string | null;
  createdAt: Date;
  removedAt: Date | null;
  _count: { likes: number };
  likes: { userId: string }[];
}

function toRecord(row: PostRow): PostRecord {
  return {
    id: row.id,
    authorId: row.authorId,
    text: row.text,
    tag: row.tag,
    stickerId: row.stickerId,
    createdAt: row.createdAt,
    removed: row.removedAt !== null,
    likes: row._count.likes,
    likedByViewer: row.likes.length > 0,
  };
}

@Injectable()
export class PrismaPostRepository implements PostRepository {
  async create(tx: Tx, post: NewPostRow): Promise<void> {
    await tx.post.create({ data: post });
  }

  async feed(
    tx: Tx,
    viewerId: string,
    limit: number,
    exclude: FeedExclusion,
  ): Promise<PostRecord[]> {
    const rows = await tx.post.findMany({
      where: {
        removedAt: null,
        author: { closedAt: null },
        authorId: { notIn: [...exclude.authorIds] },
        id: { notIn: [...exclude.postIds] },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
      include: include(viewerId),
    });
    return rows.map(toRecord);
  }

  async find(tx: Tx, viewerId: string, postId: string): Promise<PostRecord | null> {
    const row = await tx.post.findUnique({ where: { id: postId }, include: include(viewerId) });
    return row ? toRecord(row) : null;
  }

  async existsByAuthor(tx: Tx, authorId: string): Promise<boolean> {
    return (await tx.post.count({ where: { authorId } })) > 0;
  }

  async toggleLike(tx: Tx, postId: string, userId: string): Promise<void> {
    const removed = await tx.postLike.deleteMany({ where: { postId, userId } });
    if (removed.count === 0) {
      await tx.postLike.createMany({ data: [{ postId, userId }], skipDuplicates: true });
    }
  }

  async removeByAuthor(tx: Tx, authorId: string, at: Date): Promise<void> {
    await tx.post.updateMany({ where: { authorId }, data: { text: '', removedAt: at } });
  }

  async deleteLikesBy(tx: Tx, userId: string): Promise<void> {
    await tx.postLike.deleteMany({ where: { userId } });
  }
}
