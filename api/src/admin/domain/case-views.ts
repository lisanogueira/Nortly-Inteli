export type CaseStatusView = 'open' | 'resolved';
export type CaseTargetView = 'post' | 'reply' | 'room' | 'member' | 'recommendation';
export type CaseResolutionView = 'ignored' | 'removed' | 'suspended';
export type CaseReasonView = 'spam' | 'offensive' | 'misinformation' | 'inappropriate' | 'other';

export interface CaseFacts {
  id: string;
  targetType: CaseTargetView;
  status: CaseStatusView;
  resolution: CaseResolutionView | null;
  reportCount: number;
  openedAt: Date;
  dueAt: Date;
  version: number;
}

export interface CaseListItemView {
  id: string;
  targetType: CaseTargetView;
  status: CaseStatusView;
  resolution: CaseResolutionView | null;
  reportCount: number;
  topReason: CaseReasonView;
  openedAt: string;
  dueAt: string;
  version: number;
}

export function caseListItemView(facts: CaseFacts, topReason: CaseReasonView): CaseListItemView {
  return {
    id: facts.id,
    targetType: facts.targetType,
    status: facts.status,
    resolution: facts.resolution,
    reportCount: facts.reportCount,
    topReason,
    openedAt: facts.openedAt.toISOString(),
    dueAt: facts.dueAt.toISOString(),
    version: facts.version,
  };
}
