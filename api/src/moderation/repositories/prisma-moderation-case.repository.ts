import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { toJsonObject, type JsonValue } from '../../common/json';
import { lockFor } from '../../database/advisory-lock';
import { Prisma } from '../../database/generated/prisma/client';
import type { Tx } from '../../database/tx';
import type {
  CaseDecisionRecord,
  CaseEvidence,
  CaseListQuery,
  CaseRecord,
  CaseReasonCounts,
  CaseReopenChange,
  CaseResolveChange,
  CaseTarget,
  ModerationCaseRepository,
  OpenCaseSummary,
} from '../interfaces/moderation-case.repository';

const reasonsSchema = z.strictObject({
  spam: z.number(),
  offensive: z.number(),
  misinformation: z.number(),
  inappropriate: z.number(),
  other: z.number(),
});

const evidenceSchema = z
  .strictObject({
    excerpt: z.string().nullable(),
    createdAt: z.string().nullable(),
    authorName: z.string().nullable(),
    context: z.string().nullable(),
  })
  .nullable();

interface CaseRow extends Omit<CaseRecord, 'reasons' | 'evidence'> {
  reasons: unknown;
  evidence: unknown;
}

function toRecord(row: CaseRow): CaseRecord {
  return {
    ...row,
    reasons: reasonsSchema.parse(row.reasons),
    evidence: evidenceSchema.parse(row.evidence),
  };
}

function evidenceValue(
  evidence: CaseEvidence | null,
): Record<string, JsonValue> | typeof Prisma.DbNull {
  return evidence ? toJsonObject(evidence) : Prisma.DbNull;
}

function afterCursor(query: CaseListQuery): Prisma.ModerationCaseWhereInput {
  const { after, order } = query;
  if (!after) return {};
  const column = order === 'due' ? 'dueAt' : order === 'resolved' ? 'resolvedAt' : 'openedAt';
  const direction = order === 'due' ? 'gt' : 'lt';
  return {
    OR: [{ [column]: { [direction]: after.at } }, { [column]: after.at, id: { gt: after.id } }],
  };
}

function orderBy(query: CaseListQuery): Prisma.ModerationCaseOrderByWithRelationInput[] {
  if (query.order === 'due') return [{ dueAt: 'asc' }, { id: 'asc' }];
  if (query.order === 'resolved') return [{ resolvedAt: 'desc' }, { id: 'asc' }];
  return [{ openedAt: 'desc' }, { id: 'asc' }];
}

@Injectable()
export class PrismaModerationCaseRepository implements ModerationCaseRepository {
  lockTarget(tx: Tx, target: CaseTarget): Promise<void> {
    return lockFor(tx, `case:${target.type}:${target.id}`);
  }

  async findOpenFor(tx: Tx, target: CaseTarget): Promise<CaseRecord | null> {
    const row = await tx.moderationCase.findFirst({
      where: { targetType: target.type, targetId: target.id, status: 'open' },
    });
    return row ? toRecord(row) : null;
  }

  async insert(tx: Tx, record: CaseRecord): Promise<void> {
    await tx.moderationCase.create({
      data: { ...record, evidence: evidenceValue(record.evidence), reasons: record.reasons },
    });
  }

  async addReport(tx: Tx, id: string, reasons: CaseReasonCounts): Promise<CaseRecord> {
    const row = await tx.moderationCase.update({
      where: { id },
      data: { reportCount: { increment: 1 }, reasons },
    });
    return toRecord(row);
  }

  async find(tx: Tx, id: string): Promise<CaseRecord | null> {
    const row = await tx.moderationCase.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }

  async list(tx: Tx, query: CaseListQuery): Promise<CaseRecord[]> {
    const rows = await tx.moderationCase.findMany({
      where: {
        AND: [
          query.status === null ? {} : { status: query.status },
          query.targetType === null ? {} : { targetType: query.targetType },
          query.overdueAt === null ? {} : { status: 'open', dueAt: { lt: query.overdueAt } },
          afterCursor(query),
        ],
      },
      orderBy: orderBy(query),
      take: query.limit,
    });
    return rows.map(toRecord);
  }

  async summarizeOpen(tx: Tx, at: Date): Promise<OpenCaseSummary> {
    const count = await tx.moderationCase.count({ where: { status: 'open' } });
    const overdue = await tx.moderationCase.count({ where: { status: 'open', dueAt: { lt: at } } });
    const oldest = await tx.moderationCase.aggregate({
      where: { status: 'open' },
      _min: { dueAt: true },
    });
    return { count, overdue, oldestDueAt: oldest._min.dueAt };
  }

  async resolve(tx: Tx, change: CaseResolveChange): Promise<CaseRecord | null> {
    const { count } = await tx.moderationCase.updateMany({
      where: { id: change.id, version: change.expectedVersion, status: 'open' },
      data: {
        status: 'resolved',
        resolution: change.resolution,
        resolvedAt: change.resolvedAt,
        version: { increment: 1 },
      },
    });
    return count === 0 ? null : this.find(tx, change.id);
  }

  async reopen(tx: Tx, change: CaseReopenChange): Promise<CaseRecord | null> {
    const { count } = await tx.moderationCase.updateMany({
      where: { id: change.id, version: change.expectedVersion, status: 'resolved' },
      data: {
        status: 'open',
        resolution: null,
        resolvedAt: null,
        version: { increment: 1 },
      },
    });
    return count === 0 ? null : this.find(tx, change.id);
  }

  async insertDecision(tx: Tx, record: CaseDecisionRecord): Promise<void> {
    await tx.moderationCaseDecision.create({ data: record });
  }

  findDecision(tx: Tx, id: string): Promise<CaseDecisionRecord | null> {
    return tx.moderationCaseDecision.findUnique({ where: { id } });
  }

  listDecisions(tx: Tx, caseId: string): Promise<CaseDecisionRecord[]> {
    return tx.moderationCaseDecision.findMany({
      where: { caseId },
      orderBy: [{ decidedAt: 'desc' }, { id: 'desc' }],
    });
  }

  countOthersByAuthor(tx: Tx, authorId: string, excludingId: string): Promise<number> {
    return tx.moderationCase.count({ where: { authorId, id: { not: excludingId } } });
  }

  async listByAuthor(tx: Tx, authorId: string): Promise<CaseRecord[]> {
    const rows = await tx.moderationCase.findMany({
      where: { authorId },
      orderBy: [{ openedAt: 'desc' }, { id: 'asc' }],
    });
    return rows.map(toRecord);
  }

  async forgetAuthor(tx: Tx, authorId: string): Promise<number> {
    const result = await tx.moderationCase.updateMany({
      where: { authorId },
      data: { authorId: null, evidence: Prisma.DbNull },
    });
    return result.count;
  }

  async purgeEvidence(tx: Tx, resolvedBefore: Date, at: Date): Promise<number> {
    const result = await tx.moderationCase.updateMany({
      where: {
        status: 'resolved',
        resolvedAt: { lt: resolvedBefore },
        evidencePurgedAt: null,
      },
      data: { evidence: Prisma.DbNull, evidencePurgedAt: at },
    });
    return result.count;
  }
}
