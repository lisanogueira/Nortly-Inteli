import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  NewReport,
  ReportedTarget,
  ReportRepository,
  ReportTargetType,
} from '../interfaces/report.repository';

const select = { select: { name: true } } as const;
const contextLength = 80;

@Injectable()
export class PrismaReportRepository implements ReportRepository {
  async insertIfAbsent(tx: Tx, report: NewReport): Promise<boolean> {
    const { count } = await tx.report.createMany({ data: [report], skipDuplicates: true });
    return count > 0;
  }

  reportedBy(
    tx: Tx,
    reporterId: string,
  ): Promise<{ targetType: ReportTargetType; targetId: string }[]> {
    return tx.report.findMany({
      where: { reporterId },
      select: { targetType: true, targetId: true },
    });
  }

  async describeTarget(
    tx: Tx,
    targetType: ReportTargetType,
    targetId: string,
  ): Promise<ReportedTarget | null> {
    switch (targetType) {
      case 'post': {
        const post = await tx.post.findUnique({
          where: { id: targetId },
          select: { authorId: true, text: true, tag: true, createdAt: true, author: select },
        });
        if (!post) return null;
        return {
          authorId: post.authorId,
          authorName: post.author.name,
          excerpt: post.text,
          createdAt: post.createdAt,
          context: post.tag,
        };
      }
      case 'reply': {
        const reply = await tx.reply.findUnique({
          where: { id: targetId },
          select: {
            authorId: true,
            text: true,
            createdAt: true,
            author: select,
            post: { select: { text: true } },
          },
        });
        if (!reply) return null;
        return {
          authorId: reply.authorId,
          authorName: reply.author.name,
          excerpt: reply.text,
          createdAt: reply.createdAt,
          context: reply.post.text.slice(0, contextLength),
        };
      }
      case 'member': {
        const member = await tx.user.findFirst({
          where: { id: targetId, closedAt: null },
          select: { id: true, name: true, createdAt: true },
        });
        if (!member) return null;
        return {
          authorId: member.id,
          authorName: member.name,
          excerpt: null,
          createdAt: member.createdAt,
          context: null,
        };
      }
      case 'room': {
        const room = await tx.studyRoom.findUnique({
          where: { id: targetId },
          select: { creatorId: true, name: true, createdAt: true, creator: select },
        });
        if (!room) return null;
        return {
          authorId: room.creatorId,
          authorName: room.creator.name,
          excerpt: room.name,
          createdAt: room.createdAt,
          context: null,
        };
      }
    }
  }

  async deleteByReporter(tx: Tx, reporterId: string): Promise<void> {
    await tx.report.deleteMany({ where: { reporterId } });
  }
}
