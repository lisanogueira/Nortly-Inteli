export type ReviewStatus = 'pending' | 'verified' | 'refused';

export interface CandidateFacts {
  userId: string;
  name: string;
  email: string;
  jobTitle: string;
  status: ReviewStatus;
  submittedAt: Date;
  decidedAt: Date | null;
  version: number;
}

export interface MentorshipListItemView {
  userId: string;
  name: string;
  email: string;
  jobTitle: string;
  status: ReviewStatus;
  submittedAt: string;
  dueAt: string | null;
  decidedAt: string | null;
  version: number;
}

export function mentorshipListItemView(
  candidate: CandidateFacts,
  dueAt: Date | null,
): MentorshipListItemView {
  return {
    userId: candidate.userId,
    name: candidate.name,
    email: candidate.email,
    jobTitle: candidate.jobTitle,
    status: candidate.status,
    submittedAt: candidate.submittedAt.toISOString(),
    dueAt: candidate.status === 'pending' && dueAt ? dueAt.toISOString() : null,
    decidedAt: candidate.decidedAt?.toISOString() ?? null,
    version: candidate.version,
  };
}
