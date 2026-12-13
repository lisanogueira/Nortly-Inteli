import type { Tx } from '../../database/tx';

export type ReportTargetType = 'post' | 'reply' | 'room' | 'member';
export type ReportReason = 'spam' | 'offensive' | 'misinformation' | 'inappropriate' | 'other';

export interface NewReport {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  createdAt: Date;
}

export interface ReportedTarget {
  authorId: string | null;
  authorName: string | null;
  excerpt: string | null;
  createdAt: Date | null;
  context: string | null;
}

export interface ReportRepository {
  insertIfAbsent(tx: Tx, report: NewReport): Promise<boolean>;
  reportedBy(
    tx: Tx,
    reporterId: string,
  ): Promise<{ targetType: ReportTargetType; targetId: string }[]>;
  describeTarget(
    tx: Tx,
    targetType: ReportTargetType,
    targetId: string,
  ): Promise<ReportedTarget | null>;
  deleteByReporter(tx: Tx, reporterId: string): Promise<void>;
}

export const REPORT_REPOSITORY = Symbol('REPORT_REPOSITORY');
