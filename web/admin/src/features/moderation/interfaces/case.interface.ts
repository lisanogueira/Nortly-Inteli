export type CaseTargetType = 'post' | 'reply' | 'room' | 'member' | 'recommendation';
export type CaseStatus = 'open' | 'resolved';
export type CaseResolution = 'ignored' | 'removed' | 'suspended';
export type CaseAction = 'ignore' | 'remove' | 'suspend';
export type CaseReason = 'spam' | 'offensive' | 'misinformation' | 'inappropriate' | 'other';

export interface CaseListItem {
  id: string;
  targetType: CaseTargetType;
  status: CaseStatus;
  resolution: CaseResolution | null;
  reportCount: number;
  topReason: string;
  openedAt: string;
  dueAt: string;
  overdue: boolean;
  version: number;
}

export interface CaseListPage {
  items: CaseListItem[];
  nextCursor: string | null;
}

export interface CaseListFilters {
  status: CaseStatus;
  targetType: CaseTargetType | null;
  overdue: boolean;
}

export interface CaseReasonCount {
  reason: CaseReason;
  count: number;
}

export interface CaseTarget {
  available: boolean;
  excerpt: string | null;
  createdAt: string | null;
  author: { id: string; name: string } | null;
  context: string | null;
}

export interface CaseDecisionEntry {
  id: string;
  action: string;
  reason: string;
  actor: { id: string; name: string };
  decidedAt: string;
}

export interface CaseDetail extends CaseListItem {
  reasons: CaseReasonCount[];
  target: CaseTarget;
  authorHistory: {
    previousCases: number;
    activeSanction: { kind: 'suspension' | 'ban'; endsAt: string | null } | null;
  };
  decisions: CaseDecisionEntry[];
  allowedActions: CaseAction[];
  undo: { decisionId: string; until: string } | null;
}

export type CaseDecisionBody =
  | { action: 'ignore'; reason: string; version: number }
  | { action: 'remove'; reason: string; version: number }
  | { action: 'suspend'; reason: string; removeContent: boolean; version: number };
