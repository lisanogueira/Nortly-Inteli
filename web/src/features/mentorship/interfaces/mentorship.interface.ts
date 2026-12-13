export type MentorshipStatus = 'none' | 'pending' | 'verified' | 'refused';

export interface MentorshipState {
  status: MentorshipStatus;
  linkedinUrl: string | null;
  jobTitle: string | null;
  bio: string | null;
  submittedAt: string | null;
  retryAvailableAt: string | null;
  reviewBusinessDays: number;
  retryDays: number;
}

export interface ApplicationInput {
  linkedinUrl: string;
  jobTitle: string;
  reason: string;
  consent: boolean;
}

export type TrailCareer = string;

export type TrailStatus = 'review' | 'approved' | 'adjust' | 'refused';

export interface MentorTrail {
  id: string;
  name: string;
  career: TrailCareer;
  steps: string[];
  status: TrailStatus;
  submittedAt: string;
}

export interface MentorTrailState {
  trail: MentorTrail | null;
}

export interface TrailInput {
  name: string;
  career: TrailCareer;
  steps: string[];
}

export interface TrailStepField {
  title: string;
}

export interface TrailFormValues {
  name: string;
  career: TrailCareer;
  steps: TrailStepField[];
}

export type TimelineState = 'done' | 'current' | 'todo';

export interface TimelineStep {
  title: string;
  detail: string;
  state: TimelineState;
}

export interface MentorBioFormValues {
  bio: string;
}
