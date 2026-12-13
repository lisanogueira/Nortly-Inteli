export type ProposalStatus = 'review' | 'approved' | 'adjust' | 'refused';

export interface ProposalListItem {
  id: string;
  name: string;
  status: ProposalStatus;
  mentor: { id: string; name: string };
  career: { id: string; name: string };
  submittedAt: string;
  decidedAt: string | null;
  version: number;
}

export interface ProposalListPage {
  items: ProposalListItem[];
  nextCursor: string | null;
}

export interface ProposalListFilters {
  status: ProposalStatus;
}

export interface ProposalDecisionEntry {
  id: string;
  decision: string;
  message: string | null;
  actor: { id: string; name: string | null };
  decidedAt: string;
}

export interface ProposalPrevious {
  id: string;
  submittedAt: string;
  status: string;
}

export interface ProposalDetail extends ProposalListItem {
  steps: string[];
  previous: ProposalPrevious[];
  decisions: ProposalDecisionEntry[];
  draftId: string | null;
  undo: { decisionId: string; until: string } | null;
  decidable: boolean;
  convertible: boolean;
  lastMessage: string | null;
}

export type ProposalDecisionBody =
  | { decision: 'approved'; message?: string; version: number }
  | { decision: 'adjust' | 'refused'; message: string; version: number };

export type ProposalDecision = ProposalDecisionBody['decision'];
