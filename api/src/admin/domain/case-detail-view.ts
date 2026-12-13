import { allowedCaseActions, type CaseAction } from './case-actions';
import {
  caseListItemView,
  type CaseFacts,
  type CaseListItemView,
  type CaseReasonView,
} from './case-views';
import { undoWindow } from './mentorship-detail-view';

export interface CaseDetailRecord extends CaseFacts {
  authorId: string | null;
  reasons: Record<CaseReasonView, number>;
  evidence: {
    excerpt: string | null;
    createdAt: string | null;
    authorName: string | null;
    context: string | null;
  } | null;
}

export interface CaseDecisionFacts {
  id: string;
  action: string;
  reason: string;
  actorId: string;
  resultingVersion: number;
  decidedAt: Date;
}

export interface CaseDetailFacts {
  record: CaseDetailRecord;
  topReason: CaseReasonView;
  previousCases: number;
  activeSanction: { kind: 'suspension' | 'ban'; endsAt: Date | null } | null;
  decisions: CaseDecisionFacts[];
  actorNames: ReadonlyMap<string, string>;
}

export interface CaseDetailView extends CaseListItemView {
  reasons: Record<CaseReasonView, number>;
  target: {
    available: boolean;
    excerpt: string | null;
    createdAt: string | null;
    author: { id: string; name: string } | null;
    context: string | null;
  };
  authorHistory: {
    previousCases: number;
    activeSanction: { kind: 'suspension' | 'ban'; endsAt: string | null } | null;
  };
  decisions: {
    id: string;
    action: string;
    reason: string;
    actor: { id: string; name: string };
    decidedAt: string;
  }[];
  allowedActions: CaseAction[];
  undo: { decisionId: string; until: string } | null;
}

export function caseDetailView(
  facts: CaseDetailFacts,
  now: Date,
  undoMinutes: number,
): CaseDetailView {
  const { record } = facts;
  const { evidence } = record;
  const available = evidence !== null;
  const authorName = evidence?.authorName ?? null;
  return {
    ...caseListItemView(record, facts.topReason),
    reasons: record.reasons,
    target: {
      available,
      excerpt: evidence?.excerpt ?? null,
      createdAt: evidence?.createdAt ?? null,
      author:
        record.authorId !== null && authorName !== null
          ? { id: record.authorId, name: authorName }
          : null,
      context: evidence?.context ?? null,
    },
    authorHistory: {
      previousCases: facts.previousCases,
      activeSanction: facts.activeSanction && {
        kind: facts.activeSanction.kind,
        endsAt: facts.activeSanction.endsAt?.toISOString() ?? null,
      },
    },
    decisions: facts.decisions.map((decision) => ({
      id: decision.id,
      action: decision.action,
      reason: decision.reason,
      actor: {
        id: decision.actorId,
        name: facts.actorNames.get(decision.actorId) ?? decision.actorId,
      },
      decidedAt: decision.decidedAt.toISOString(),
    })),
    allowedActions: allowedCaseActions(record, available),
    undo: undoWindow(
      record.version,
      facts.decisions.map((decision) => ({
        id: decision.id,
        decision: decision.action,
        resultingVersion: decision.resultingVersion,
        decidedAt: decision.decidedAt,
      })),
      now,
      undoMinutes,
    ),
  };
}
