const millisecondsPerDay = 86_400_000;

export interface MentorshipStateInput {
  status: 'pending' | 'verified' | 'refused';
  jobTitle: string;
  bio: string;
  submittedAt: Date;
  decidedAt: Date | null;
}

export interface MentorshipStateView {
  status: 'none' | 'pending' | 'verified' | 'refused';
  linkedinUrl: string | null;
  jobTitle: string | null;
  bio: string | null;
  submittedAt: string | null;
  retryAvailableAt: string | null;
  reviewBusinessDays: number;
  retryDays: number;
  decisionReason: string | null;
}

export function retryDate(
  record: Pick<MentorshipStateInput, 'status' | 'decidedAt'>,
  retryDays: number,
): Date | null {
  if (record.status !== 'refused' || !record.decidedAt) return null;
  return new Date(record.decidedAt.getTime() + retryDays * millisecondsPerDay);
}

export function mentorshipState(
  record: MentorshipStateInput | null,
  fallback: { linkedinUrl: string | null; jobTitle: string },
  now: Date,
  rules: { reviewBusinessDays: number; retryDays: number },
  decisionReason: string | null = null,
): MentorshipStateView {
  const retry = record ? retryDate(record, rules.retryDays) : null;
  return {
    status: record?.status ?? 'none',
    linkedinUrl: fallback.linkedinUrl,
    jobTitle: record?.jobTitle ?? (fallback.jobTitle || null),
    bio: record?.status === 'verified' ? record.bio : null,
    submittedAt: record?.submittedAt.toISOString() ?? null,
    retryAvailableAt: retry && retry.getTime() > now.getTime() ? retry.toISOString() : null,
    reviewBusinessDays: rules.reviewBusinessDays,
    retryDays: rules.retryDays,
    decisionReason: record?.status === 'refused' ? decisionReason : null,
  };
}
