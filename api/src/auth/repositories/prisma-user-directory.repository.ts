import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../database/generated/prisma/client';
import type { Tx } from '../../database/tx';
import type {
  DirectoryDetailRow,
  DirectoryQuery,
  DirectoryRow,
  UserDirectoryRepository,
} from '../interfaces/user-directory.repository';

const select = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  closedAt: true,
  adminVersion: true,
  onboardingCompletedAt: true,
  sanctions: { orderBy: [{ startsAt: 'desc' }, { id: 'desc' }] },
} satisfies Prisma.UserSelect;

type Row = Prisma.UserGetPayload<{ select: typeof select }>;

function toRow({ onboardingCompletedAt, ...row }: Row): DirectoryRow {
  return { ...row, onboardingCompleted: onboardingCompletedAt !== null };
}

function activeSanction(at: Date): Prisma.AccountSanctionWhereInput {
  return {
    liftedAt: null,
    OR: [{ kind: 'ban' }, { kind: 'suspension', startsAt: { lte: at }, endsAt: { gt: at } }],
  };
}

function statusFilter(query: DirectoryQuery): Prisma.UserWhereInput {
  const ban: Prisma.AccountSanctionWhereInput = { kind: 'ban', liftedAt: null };
  switch (query.status) {
    case 'closed':
      return { closedAt: { not: null } };
    case 'banned':
      return { closedAt: null, sanctions: { some: ban } };
    case 'suspended':
      return {
        closedAt: null,
        sanctions: { none: ban, some: { kind: 'suspension', ...activeSanction(query.at) } },
      };
    case 'open':
      return { closedAt: null, sanctions: { none: activeSanction(query.at) } };
    case null:
      return {};
  }
}

function prefixFilter(prefix: string | null): Prisma.UserWhereInput {
  if (prefix === null) return {};
  return {
    OR: [
      { email: { startsWith: prefix.toLowerCase() } },
      { name: { startsWith: prefix, mode: 'insensitive' } },
    ],
  };
}

function afterCursor(query: DirectoryQuery): Prisma.UserWhereInput {
  if (!query.after) return {};
  return {
    OR: [
      { createdAt: { lt: query.after.at } },
      { createdAt: query.after.at, id: { gt: query.after.id } },
    ],
  };
}

@Injectable()
export class PrismaUserDirectoryRepository implements UserDirectoryRepository {
  async search(tx: Tx, query: DirectoryQuery): Promise<DirectoryRow[]> {
    const rows = await tx.user.findMany({
      where: { AND: [prefixFilter(query.prefix), statusFilter(query), afterCursor(query)] },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: query.limit,
      select,
    });
    return rows.map(toRow);
  }

  async find(tx: Tx, id: string): Promise<DirectoryDetailRow | null> {
    const row = await tx.user.findUnique({
      where: { id },
      select: {
        ...select,
        enrollment: { select: { career: { select: { id: true, name: true } } } },
      },
    });
    if (!row) return null;
    const { enrollment, ...rest } = row;
    return { ...toRow(rest), career: enrollment?.career ?? null };
  }

  countCreatedBetween(tx: Tx, from: Date, to: Date): Promise<number> {
    return tx.user.count({ where: { createdAt: { gte: from, lte: to } } });
  }
}
