import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../database/generated/prisma/client';
import type { Tx } from '../../database/tx';
import type {
  MentorshipCandidate,
  MentorshipReviewCursor,
  MentorshipReviewQuery,
  MentorshipApplicationRecord,
  MentorshipRecord,
  MentorshipRepository,
  MentorshipTransition,
  NewMentorshipApplication,
  PendingMentorship,
} from '../interfaces/mentorship.repository';

const withPerson = { user: { select: { name: true, email: true } } } as const;

interface CandidateRow extends MentorshipRecord {
  user: { name: string; email: string };
}

function toCandidate({ user, ...record }: CandidateRow): MentorshipCandidate {
  return { ...record, name: user.name, email: user.email };
}

function searchWhere(search: string | null): Prisma.MentorshipWhereInput {
  if (search === null) return {};
  const matches = { contains: search, mode: 'insensitive' } as const;
  return { user: { OR: [{ name: matches }, { email: matches }] } };
}

function afterDecided(after: MentorshipReviewCursor): Prisma.MentorshipWhereInput {
  const sameKey = { decidedAt: after.at, userId: { gt: after.userId } };
  if (after.at === null) return sameKey;
  return { OR: [{ decidedAt: { lt: after.at } }, sameKey, { decidedAt: null }] };
}

function afterSubmitted(
  after: MentorshipReviewCursor | null,
  direction: 'gt' | 'lt',
): Prisma.MentorshipWhereInput {
  if (!after?.at) return {};
  return {
    OR: [
      { submittedAt: { [direction]: after.at } },
      { submittedAt: after.at, userId: { gt: after.userId } },
    ],
  };
}

function reviewOrder(query: MentorshipReviewQuery): {
  orderBy: Prisma.MentorshipOrderByWithRelationInput[];
  after: Prisma.MentorshipWhereInput;
} {
  const { status, after } = query;
  if (status === 'pending') {
    return {
      orderBy: [{ submittedAt: 'asc' }, { userId: 'asc' }],
      after: afterSubmitted(after, 'gt'),
    };
  }
  if (status === null) {
    return {
      orderBy: [{ submittedAt: 'desc' }, { userId: 'asc' }],
      after: afterSubmitted(after, 'lt'),
    };
  }
  return {
    orderBy: [{ decidedAt: { sort: 'desc', nulls: 'last' } }, { userId: 'asc' }],
    after: after ? afterDecided(after) : {},
  };
}

@Injectable()
export class PrismaMentorshipRepository implements MentorshipRepository {
  find(tx: Tx, userId: string): Promise<MentorshipRecord | null> {
    return tx.mentorship.findUnique({ where: { userId } });
  }

  async submitApplication(
    tx: Tx,
    application: NewMentorshipApplication,
  ): Promise<MentorshipRecord> {
    const { id, userId, ...fields } = application;
    await tx.mentorshipApplication.create({ data: { id, userId, ...fields, status: 'pending' } });
    return tx.mentorship.upsert({
      where: { userId },
      create: { userId, ...fields, status: 'pending', currentApplicationId: id },
      update: {
        ...fields,
        status: 'pending',
        decidedAt: null,
        currentApplicationId: id,
        version: { increment: 1 },
      },
    });
  }

  listApplications(tx: Tx, userId: string): Promise<MentorshipApplicationRecord[]> {
    return tx.mentorshipApplication.findMany({
      where: { userId },
      orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
    });
  }

  async transition(tx: Tx, change: MentorshipTransition): Promise<MentorshipRecord | null> {
    const { userId, expectedVersion, expectedStatus, status, decidedAt } = change;
    const { count } = await tx.mentorship.updateMany({
      where: { userId, version: expectedVersion, status: expectedStatus },
      data: { status, decidedAt, version: { increment: 1 } },
    });
    if (count === 0) return null;
    const record = await tx.mentorship.findUniqueOrThrow({ where: { userId } });
    if (record.currentApplicationId) {
      await tx.mentorshipApplication.update({
        where: { id: record.currentApplicationId },
        data: { status, decidedAt },
      });
    }
    return record;
  }

  async listPending(tx: Tx): Promise<PendingMentorship[]> {
    const rows = await tx.mentorship.findMany({
      where: { status: 'pending', user: { closedAt: null } },
      orderBy: { submittedAt: 'asc' },
      include: { user: { select: { name: true, email: true } } },
    });
    return rows.map(({ user, ...record }) => ({ ...record, name: user.name, email: user.email }));
  }

  async listForReview(tx: Tx, query: MentorshipReviewQuery): Promise<MentorshipCandidate[]> {
    const order = reviewOrder(query);
    const rows = await tx.mentorship.findMany({
      where: {
        AND: [
          query.status === null ? {} : { status: query.status },
          { user: { closedAt: null } },
          searchWhere(query.search),
          order.after,
        ],
      },
      orderBy: order.orderBy,
      take: query.limit,
      include: withPerson,
    });
    return rows.map(toCandidate);
  }

  async findCandidate(tx: Tx, userId: string): Promise<MentorshipCandidate | null> {
    const row = await tx.mentorship.findFirst({
      where: { userId, user: { closedAt: null } },
      include: withPerson,
    });
    return row ? toCandidate(row) : null;
  }

  listVerified(tx: Tx): Promise<MentorshipRecord[]> {
    return tx.mentorship.findMany({
      where: { status: 'verified', user: { closedAt: null } },
      orderBy: { submittedAt: 'asc' },
    });
  }

  async verifiedAmong(tx: Tx, userIds: readonly string[]): Promise<Set<string>> {
    const rows = await tx.mentorship.findMany({
      where: { status: 'verified', userId: { in: [...userIds] }, user: { closedAt: null } },
      select: { userId: true },
    });
    return new Set(rows.map((row) => row.userId));
  }

  async setBio(tx: Tx, userId: string, bio: string): Promise<void> {
    await tx.mentorship.update({ where: { userId }, data: { bio } });
  }
}
