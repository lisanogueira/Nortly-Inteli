import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type { NewReplyRow, ReplyRecord, ReplyRepository } from '../interfaces/reply.repository';

function include(viewerId: string) {
  return {
    _count: { select: { likes: true } },
    likes: { where: { userId: viewerId }, select: { userId: true } },
  } as const;
}

interface ReplyRow {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: Date;
  _count: { likes: number };
  likes: { userId: string }[];
}

function toRecord(row: ReplyRow): ReplyRecord {
  return {
    id: row.id,
    postId: row.postId,
    authorId: row.authorId,
    text: row.text,
    createdAt: row.createdAt,
    likes: row._count.likes,
    likedByViewer: row.likes.length > 0,
  };
}

@Injectable()
export class PrismaReplyRepository implements ReplyRepository {
  async create(tx: Tx, reply: NewReplyRow): Promise<void> {
    await tx.reply.create({ data: reply });
  }

  async listByPosts(tx: Tx, viewerId: string, postIds: readonly string[]): Promise<ReplyRecord[]> {
    const rows = await tx.reply.findMany({
      where: { postId: { in: [...postIds] }, removedAt: null, author: { closedAt: null } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      include: include(viewerId),
    });
    return rows.map(toRecord);
  }

  async find(
    tx: Tx,
    viewerId: string,
    postId: string,
    replyId: string,
  ): Promise<ReplyRecord | null> {
    const row = await tx.reply.findFirst({
      where: { id: replyId, postId, removedAt: null, author: { closedAt: null } },
      include: include(viewerId),
    });
    return row ? toRecord(row) : null;
  }

  async countByAuthors(tx: Tx, authorIds: readonly string[]): Promise<Map<string, number>> {
    const rows = await tx.reply.groupBy({
      by: ['authorId'],
      where: { authorId: { in: [...authorIds] }, removedAt: null },
      _count: { _all: true },
    });
    return new Map(rows.map((row) => [row.authorId, row._count._all]));
  }

  async toggleLike(tx: Tx, replyId: string, userId: string): Promise<void> {
    const removed = await tx.replyLike.deleteMany({ where: { replyId, userId } });
    if (removed.count === 0) {
      await tx.replyLike.createMany({ data: [{ replyId, userId }], skipDuplicates: true });
    }
  }

  async deleteByAuthor(tx: Tx, authorId: string): Promise<void> {
    await tx.reply.deleteMany({ where: { authorId } });
  }

  async deleteLikesBy(tx: Tx, userId: string): Promise<void> {
    await tx.replyLike.deleteMany({ where: { userId } });
  }
}
