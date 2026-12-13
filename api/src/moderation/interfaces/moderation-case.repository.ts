import type { Tx } from '../../database/tx';

export const caseTargetTypes = ['post', 'reply', 'room', 'member', 'recommendation'] as const;
export type CaseTargetType = (typeof caseTargetTypes)[number];

export const caseReasons = [
  'spam',
  'offensive',
  'misinformation',
  'inappropriate',
  'other',
] as const;
export type CaseReason = (typeof caseReasons)[number];

export type CaseReasonCounts = Record<CaseReason, number>;

export type CaseStatus = 'open' | 'resolved';
export type CaseResolution = 'ignored' | 'removed' | 'suspended';

export interface CaseTarget {
  type: CaseTargetType;
  id: string;
}

export interface CaseEvidence {
  excerpt: string | null;
  createdAt: string | null;
  authorName: string | null;
  context: string | null;
}

export interface CaseRecord {
  id: string;
  targetType: CaseTargetType;
  targetId: string;
  authorId: string | null;
  status: CaseStatus;
  resolution: CaseResolution | null;
  reportCount: number;
  reasons: CaseReasonCounts;
  evidence: CaseEvidence | null;
  openedAt: Date;
  dueAt: Date;
  resolvedAt: Date | null;
  evidencePurgedAt: Date | null;
  version: number;
}

export interface CaseDecisionRecord {
  id: string;
  caseId: string;
  action: string;
  reason: string;
  actorId: string;
  resultingVersion: number;
  compensatesId: string | null;
  sanctionId: string | null;
  decidedAt: Date;
}

export type CaseListOrder = 'due' | 'resolved' | 'opened';

export interface CaseListCursor {
  at: Date;
  id: string;
}

export interface CaseListQuery {
  order: CaseListOrder;
  status: CaseStatus | null;
  targetType: CaseTargetType | null;
  overdueAt: Date | null;
  after: CaseListCursor | null;
  limit: number;
}

export interface CaseResolveChange {
  id: string;
  expectedVersion: number;
  resolution: CaseResolution;
  resolvedAt: Date;
}

export interface CaseReopenChange {
  id: string;
  expectedVersion: number;
}

export interface OpenCaseSummary {
  count: number;
  overdue: number;
  oldestDueAt: Date | null;
}

export interface ModerationCaseRepository {
  lockTarget(tx: Tx, target: CaseTarget): Promise<void>;
  findOpenFor(tx: Tx, target: CaseTarget): Promise<CaseRecord | null>;
  insert(tx: Tx, record: CaseRecord): Promise<void>;
  addReport(tx: Tx, id: string, reasons: CaseReasonCounts): Promise<CaseRecord>;
  find(tx: Tx, id: string): Promise<CaseRecord | null>;
  list(tx: Tx, query: CaseListQuery): Promise<CaseRecord[]>;
  summarizeOpen(tx: Tx, at: Date): Promise<OpenCaseSummary>;
  resolve(tx: Tx, change: CaseResolveChange): Promise<CaseRecord | null>;
  reopen(tx: Tx, change: CaseReopenChange): Promise<CaseRecord | null>;
  insertDecision(tx: Tx, record: CaseDecisionRecord): Promise<void>;
  findDecision(tx: Tx, id: string): Promise<CaseDecisionRecord | null>;
  listDecisions(tx: Tx, caseId: string): Promise<CaseDecisionRecord[]>;
  countOthersByAuthor(tx: Tx, authorId: string, excludingId: string): Promise<number>;
  listByAuthor(tx: Tx, authorId: string): Promise<CaseRecord[]>;
  forgetAuthor(tx: Tx, authorId: string): Promise<number>;
  purgeEvidence(tx: Tx, resolvedBefore: Date, at: Date): Promise<number>;
}

export const MODERATION_CASE_REPOSITORY = Symbol('MODERATION_CASE_REPOSITORY');
