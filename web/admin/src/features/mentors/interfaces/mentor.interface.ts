export type MentorStatus = 'pending' | 'verified' | 'refused';

export interface MentorListItem {
  userId: string;
  name: string;
  email: string;
  jobTitle: string;
  status: MentorStatus;
  submittedAt: string;
  dueAt: string | null;
  decidedAt: string | null;
  version: number;
}

export interface MentorListPage {
  items: MentorListItem[];
  nextCursor: string | null;
}

export interface MentorListFilters {
  status: MentorStatus;
  q: string;
}

export interface MentorChecklist {
  linkedinMatches: boolean;
  roleConfirmed: boolean;
  motivationAdequate: boolean;
}

export interface MentorDecisionEntry {
  id: string;
  decision: 'verified' | 'refused' | 'undo';
  reason: string | null;
  checklist: MentorChecklist | null;
  actor: { id: string; name: string | null };
  decidedAt: string;
}

export interface MentorApplication {
  id: string;
  submittedAt: string;
  status: string;
  decidedAt: string | null;
}

export interface MentorDetail extends MentorListItem {
  linkedinUrl: string;
  reason: string;
  applications: MentorApplication[];
  decisions: MentorDecisionEntry[];
  undo: { decisionId: string; until: string } | null;
  retryAvailableAt: string | null;
}

export type MentorDecisionBody =
  | { decision: 'verified'; checklist: MentorChecklist; reason?: string; version: number }
  | { decision: 'refused'; reason: string; checklist: MentorChecklist; version: number };

export type MentorFailure = 'forbidden' | 'conflict' | 'invalid' | 'failure';
