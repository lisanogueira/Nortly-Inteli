import { Injectable } from '@nestjs/common';
import { lockFor } from '../../database/advisory-lock';
import type { Prisma } from '../../database/generated/prisma/client';
import type { Tx } from '../../database/tx';
import type {
  MentorTrailRecord,
  MentorTrailRepository,
  MentorTrailTransition,
  TrailCandidate,
  TrailInReview,
  TrailReviewCursor,
  TrailReviewQuery,
} from '../interfaces/mentor-trail.repository';

const withNames = {
  mentor: { select: { name: true } },
  career: { select: { name: true } },
} as const;

interface CandidateRow extends MentorTrailRecord {
  mentor: { name: string };
  career: { name: string };
}

function toCandidate({ mentor, career, ...record }: CandidateRow): TrailCandidate {
  return { ...record, mentorName: mentor.name, careerName: career.name };
}

function afterCursor(
  after: TrailReviewCursor | null,
  direction: 'gt' | 'lt',
): Prisma.MentorTrailWhereInput {
  if (!after) return {};
  return {
    OR: [
      { submittedAt: { [direction]: after.at } },
      { submittedAt: after.at, id: { gt: after.id } },
    ],
  };
}

@Injectable()
export class PrismaMentorTrailRepository implements MentorTrailRepository {
  create(
    tx: Tx,
    record: Omit<MentorTrailRecord, 'status' | 'decidedAt' | 'version'>,
  ): Promise<MentorTrailRecord> {
    return tx.mentorTrail.create({ data: { ...record, status: 'review' } });
  }

  lockMentor(tx: Tx, mentorId: string): Promise<void> {
    return lockFor(tx, `mentor-trail:${mentorId}`);
  }

  latestOf(tx: Tx, mentorId: string): Promise<MentorTrailRecord | null> {
    return tx.mentorTrail.findFirst({ where: { mentorId }, orderBy: { submittedAt: 'desc' } });
  }

  find(tx: Tx, id: string): Promise<MentorTrailRecord | null> {
    return tx.mentorTrail.findUnique({ where: { id } });
  }

  async transition(tx: Tx, change: MentorTrailTransition): Promise<MentorTrailRecord | null> {
    const { count } = await tx.mentorTrail.updateMany({
      where: { id: change.id, version: change.expectedVersion, status: change.expectedStatus },
      data: {
        status: change.status,
        decidedAt: change.decidedAt,
        version: { increment: 1 },
      },
    });
    if (count === 0) return null;
    return tx.mentorTrail.findUniqueOrThrow({ where: { id: change.id } });
  }

  async listInReview(tx: Tx): Promise<TrailInReview[]> {
    const rows = await tx.mentorTrail.findMany({
      where: { status: 'review', mentor: { closedAt: null } },
      orderBy: { submittedAt: 'asc' },
      include: { mentor: { select: { name: true } } },
    });
    return rows.map(({ mentor, ...record }) => ({ ...record, mentorName: mentor.name }));
  }

  async countApproved(tx: Tx, mentorIds: readonly string[]): Promise<Map<string, number>> {
    const rows = await tx.mentorTrail.groupBy({
      by: ['mentorId'],
      where: { status: 'approved', mentorId: { in: [...mentorIds] } },
      _count: { _all: true },
    });
    return new Map(rows.map((row) => [row.mentorId, row._count._all]));
  }

  async listForReview(tx: Tx, query: TrailReviewQuery): Promise<TrailCandidate[]> {
    const oldestFirst = query.status === 'review';
    const rows = await tx.mentorTrail.findMany({
      where: {
        AND: [
          query.status === null ? {} : { status: query.status },
          query.mentorId === null ? {} : { mentorId: query.mentorId },
          query.careerId === null ? {} : { careerId: query.careerId },
          { mentor: { closedAt: null } },
          afterCursor(query.after, oldestFirst ? 'gt' : 'lt'),
        ],
      },
      orderBy: [{ submittedAt: oldestFirst ? 'asc' : 'desc' }, { id: 'asc' }],
      take: query.limit,
      include: withNames,
    });
    return rows.map(toCandidate);
  }

  async findCandidate(tx: Tx, id: string): Promise<TrailCandidate | null> {
    const row = await tx.mentorTrail.findFirst({
      where: { id, mentor: { closedAt: null } },
      include: withNames,
    });
    return row ? toCandidate(row) : null;
  }

  listEarlier(tx: Tx, trail: MentorTrailRecord): Promise<MentorTrailRecord[]> {
    return tx.mentorTrail.findMany({
      where: {
        mentorId: trail.mentorId,
        careerId: trail.careerId,
        submittedAt: { lt: trail.submittedAt },
      },
      orderBy: [{ submittedAt: 'desc' }, { id: 'asc' }],
    });
  }
}
