import {
  mentorshipListItemView,
  type CandidateFacts,
  type MentorshipListItemView,
} from './mentorship-views';

const millisecondsPerMinute = 60_000;

export interface ChecklistFacts {
  linkedinMatches: boolean;
  roleConfirmed: boolean;
  motivationAdequate: boolean;
}

export interface DetailCandidateFacts extends CandidateFacts {
  linkedinUrl: string;
  reason: string;
}

export interface ApplicationFacts {
  id: string;
  submittedAt: Date;
  status: string;
  decidedAt: Date | null;
}

export interface DecisionFacts {
  id: string;
  decision: 'verified' | 'refused' | 'undo';
  reason: string | null;
  checklist: ChecklistFacts | null;
  actorId: string;
  resultingVersion: number;
  decidedAt: Date;
}

export interface MentorshipDetailFacts {
  candidate: DetailCandidateFacts;
  dueAt: Date | null;
  retryAvailableAt: Date | null;
  applications: ApplicationFacts[];
  decisions: DecisionFacts[];
  actorNames: ReadonlyMap<string, string>;
}

export interface DecisionView {
  id: string;
  decision: 'verified' | 'refused' | 'undo';
  reason: string | null;
  checklist: ChecklistFacts | null;
  actor: { id: string; name: string | null };
  decidedAt: string;
}

export interface MentorshipDetailView extends MentorshipListItemView {
  linkedinUrl: string;
  reason: string;
  applications: { id: string; submittedAt: string; status: string; decidedAt: string | null }[];
  decisions: DecisionView[];
  undo: { decisionId: string; until: string } | null;
  retryAvailableAt: string | null;
}

export interface UndoCandidate {
  id: string;
  decision: string;
  resultingVersion: number;
  decidedAt: Date;
}

export function undoWindow(
  version: number,
  decisions: readonly UndoCandidate[],
  now: Date,
  undoMinutes: number,
): { decisionId: string; until: string } | null {
  const latest = [...decisions]
    .sort((left, right) => right.decidedAt.getTime() - left.decidedAt.getTime())
    .find((decision) => decision.decision !== 'undo' && decision.resultingVersion === version);
  if (!latest) return null;
  const until = new Date(latest.decidedAt.getTime() + undoMinutes * millisecondsPerMinute);
  return now.getTime() <= until.getTime()
    ? { decisionId: latest.id, until: until.toISOString() }
    : null;
}

export function mentorshipDetailView(
  facts: MentorshipDetailFacts,
  now: Date,
  undoMinutes: number,
): MentorshipDetailView {
  const { candidate } = facts;
  return {
    ...mentorshipListItemView(candidate, facts.dueAt),
    linkedinUrl: candidate.linkedinUrl,
    reason: candidate.reason,
    applications: facts.applications.map((application) => ({
      id: application.id,
      submittedAt: application.submittedAt.toISOString(),
      status: application.status,
      decidedAt: application.decidedAt?.toISOString() ?? null,
    })),
    decisions: facts.decisions.map((decision) => ({
      id: decision.id,
      decision: decision.decision,
      reason: decision.reason,
      checklist: decision.checklist,
      actor: { id: decision.actorId, name: facts.actorNames.get(decision.actorId) ?? null },
      decidedAt: decision.decidedAt.toISOString(),
    })),
    undo: undoWindow(candidate.version, facts.decisions, now, undoMinutes),
    retryAvailableAt: facts.retryAvailableAt?.toISOString() ?? null,
  };
}
