export interface MentorTrailViewInput {
  id: string;
  name: string;
  careerId: string;
  steps: string[];
  status: 'review' | 'approved' | 'adjust' | 'refused';
  submittedAt: Date;
}

export interface MentorTrailView {
  id: string;
  name: string;
  career: string;
  steps: string[];
  status: 'review' | 'approved' | 'adjust' | 'refused';
  submittedAt: string;
}

export interface MentorTrailStateView {
  trail: MentorTrailView | null;
  decisionMessage: string | null;
}

export function mentorTrailView(
  record: MentorTrailViewInput | null,
  decisionMessage: string | null = null,
): MentorTrailStateView {
  if (!record) return { trail: null, decisionMessage: null };
  return {
    decisionMessage:
      record.status === 'adjust' || record.status === 'refused' ? decisionMessage : null,
    trail: {
      id: record.id,
      name: record.name,
      career: record.careerId,
      steps: record.steps,
      status: record.status,
      submittedAt: record.submittedAt.toISOString(),
    },
  };
}
