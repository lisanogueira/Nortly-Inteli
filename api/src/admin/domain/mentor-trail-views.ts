import { undoWindow } from './mentorship-detail-view';

export type TrailReviewStatus = 'review' | 'approved' | 'adjust' | 'refused';

export interface TrailFacts {
  id: string;
  name: string;
  status: TrailReviewStatus;
  mentorId: string;
  mentorName: string;
  careerId: string;
  careerName: string;
  steps: string[];
  submittedAt: Date;
  decidedAt: Date | null;
  version: number;
}

export interface TrailDecisionFacts {
  id: string;
  decision: string;
  message: string | null;
  actorId: string;
  resultingVersion: number;
  decidedAt: Date;
}

export interface TrailDetailFacts {
  trail: TrailFacts;
  previous: { id: string; submittedAt: Date; status: string }[];
  decisions: TrailDecisionFacts[];
  actorNames: ReadonlyMap<string, string>;
  draftId: string | null;
  undoBlocked: boolean;
}

export interface MentorTrailListItemView {
  id: string;
  name: string;
  status: TrailReviewStatus;
  mentor: { id: string; name: string };
  career: { id: string; name: string };
  submittedAt: string;
  decidedAt: string | null;
  version: number;
}

export interface MentorTrailDetailView extends MentorTrailListItemView {
  steps: string[];
  previous: { id: string; submittedAt: string; status: string }[];
  decisions: {
    id: string;
    decision: string;
    message: string | null;
    actor: { id: string; name: string | null };
    decidedAt: string;
  }[];
  draftId: string | null;
  undo: { decisionId: string; until: string } | null;
}

export function mentorTrailListItemView(trail: TrailFacts): MentorTrailListItemView {
  return {
    id: trail.id,
    name: trail.name,
    status: trail.status,
    mentor: { id: trail.mentorId, name: trail.mentorName },
    career: { id: trail.careerId, name: trail.careerName },
    submittedAt: trail.submittedAt.toISOString(),
    decidedAt: trail.decidedAt?.toISOString() ?? null,
    version: trail.version,
  };
}

export function mentorTrailDetailView(
  facts: TrailDetailFacts,
  now: Date,
  undoMinutes: number,
): MentorTrailDetailView {
  const { trail } = facts;
  const undo = facts.undoBlocked
    ? null
    : undoWindow(trail.version, facts.decisions, now, undoMinutes);
  return {
    ...mentorTrailListItemView(trail),
    steps: trail.steps,
    previous: facts.previous.map((entry) => ({
      id: entry.id,
      submittedAt: entry.submittedAt.toISOString(),
      status: entry.status,
    })),
    decisions: facts.decisions.map((decision) => ({
      id: decision.id,
      decision: decision.decision,
      message: decision.message,
      actor: { id: decision.actorId, name: facts.actorNames.get(decision.actorId) ?? null },
      decidedAt: decision.decidedAt.toISOString(),
    })),
    draftId: facts.draftId,
    undo,
  };
}
