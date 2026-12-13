import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { NotFoundError } from '../common/app-error';
import { cursorInstant, decodeCursor, encodeCursor, invalidCursor } from '../common/cursor';
import { newId } from '../common/ids';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { emptyReasons, withReason } from './case-reasons';
import {
  MODERATION_CASE_REPOSITORY,
  caseTargetTypes,
  type CaseDecisionRecord,
  type CaseEvidence,
  type CaseListOrder,
  type CaseReason,
  type CaseRecord,
  type CaseStatus,
  type CaseTarget,
  type CaseTargetType,
  type ModerationCaseRepository,
  type OpenCaseSummary,
} from './interfaces/moderation-case.repository';

export interface OpenCaseInput {
  target: CaseTarget;
  authorId: string | null;
  reason: CaseReason;
  evidence: CaseEvidence | null;
}

export interface CaseListRequest {
  status: CaseStatus | null;
  targetType: CaseTargetType | null;
  overdue: boolean;
  cursor: string | null;
  limit: number;
}

export interface CasePage {
  items: CaseRecord[];
  nextCursor: string | null;
}

const excerptLimit = 1000;
const millisecondsPerHour = 3_600_000;
const millisecondsPerDay = 86_400_000;

const cursorSchema = z.tuple([
  z.enum(['open', 'resolved', 'all']),
  z.enum(caseTargetTypes).nullable(),
  z.enum(['overdue', 'any']),
  cursorInstant,
  z.string().min(1).max(64),
]);

function orderFor(request: CaseListRequest): CaseListOrder {
  if (request.status === 'open' || request.overdue) return 'due';
  return request.status === 'resolved' ? 'resolved' : 'opened';
}

function sortKey(record: CaseRecord, order: CaseListOrder): Date {
  if (order === 'due') return record.dueAt;
  if (order === 'resolved') return record.resolvedAt ?? record.openedAt;
  return record.openedAt;
}

function clipped(evidence: CaseEvidence | null): CaseEvidence | null {
  if (!evidence) return null;
  return { ...evidence, excerpt: evidence.excerpt?.slice(0, excerptLimit) ?? null };
}

@Injectable()
export class ModerationCases {
  constructor(
    @Inject(MODERATION_CASE_REPOSITORY) private readonly cases: ModerationCaseRepository,
  ) {}

  async open(tx: Tx, input: OpenCaseInput, at: Date): Promise<CaseRecord> {
    await this.cases.lockTarget(tx, input.target);
    const existing = await this.cases.findOpenFor(tx, input.target);
    if (existing) {
      return this.cases.addReport(tx, existing.id, withReason(existing.reasons, input.reason));
    }
    const record: CaseRecord = {
      id: newId(),
      targetType: input.target.type,
      targetId: input.target.id,
      authorId: input.authorId,
      status: 'open',
      resolution: null,
      reportCount: 1,
      reasons: withReason(emptyReasons(), input.reason),
      evidence: clipped(input.evidence),
      openedAt: at,
      dueAt: new Date(at.getTime() + productRules.caseDueHours * millisecondsPerHour),
      resolvedAt: null,
      evidencePurgedAt: null,
      version: 1,
    };
    await this.cases.insert(tx, record);
    return record;
  }

  forgetAuthor(tx: Tx, authorId: string): Promise<number> {
    return this.cases.forgetAuthor(tx, authorId);
  }

  purgeEvidence(tx: Tx, at: Date): Promise<number> {
    const cutoff = new Date(at.getTime() - productRules.evidenceRetentionDays * millisecondsPerDay);
    return this.cases.purgeEvidence(tx, cutoff, at);
  }

  openQueue(tx: Tx, at: Date): Promise<OpenCaseSummary> {
    return this.cases.summarizeOpen(tx, at);
  }

  async list(tx: Tx, request: CaseListRequest, at: Date): Promise<CasePage> {
    const order = orderFor(request);
    const after = request.cursor === null ? null : this.readCursor(request);
    const rows = await this.cases.list(tx, {
      order,
      status: request.status,
      targetType: request.targetType,
      overdueAt: request.overdue ? at : null,
      after,
      limit: request.limit + 1,
    });
    const items = rows.slice(0, request.limit);
    const last = items.at(-1);
    const nextCursor =
      rows.length > request.limit && last
        ? encodeCursor([
            request.status ?? 'all',
            request.targetType,
            request.overdue ? 'overdue' : 'any',
            sortKey(last, order).toISOString(),
            last.id,
          ])
        : null;
    return { items, nextCursor };
  }

  find(tx: Tx, id: string): Promise<CaseRecord | null> {
    return this.cases.find(tx, id);
  }

  async require(tx: Tx, id: string): Promise<CaseRecord> {
    const record = await this.cases.find(tx, id);
    if (!record) throw new NotFoundError('Case not found', 'case_not_found');
    return record;
  }

  decisions(tx: Tx, caseId: string): Promise<CaseDecisionRecord[]> {
    return this.cases.listDecisions(tx, caseId);
  }

  byAuthor(tx: Tx, authorId: string): Promise<CaseRecord[]> {
    return this.cases.listByAuthor(tx, authorId);
  }

  previousCases(tx: Tx, record: Pick<CaseRecord, 'id' | 'authorId'>): Promise<number> {
    if (record.authorId === null) return Promise.resolve(0);
    return this.cases.countOthersByAuthor(tx, record.authorId, record.id);
  }

  private readCursor(request: CaseListRequest): { at: Date; id: string } {
    const [status, targetType, overdue, at, id] = decodeCursor(request.cursor ?? '', cursorSchema);
    const sameFilter =
      status === (request.status ?? 'all') &&
      targetType === request.targetType &&
      overdue === (request.overdue ? 'overdue' : 'any');
    if (!sameFilter) throw invalidCursor();
    return { at, id };
  }
}
