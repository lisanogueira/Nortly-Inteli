import type { CareerId } from './post.interface';

export interface MentorRecommendation {
  title: string;
  stage: string;
}

export type ProfileLinkKind = 'linkedin' | 'github';

export interface ProfileLink {
  kind: ProfileLinkKind;
  handle: string;
}

export interface Mentor {
  id: string;
  name: string;
  title: string;
  careerId: CareerId | null;
  avatarUrl: string | null;
  bio: string;
  level: number | null;
  streakDays: number | null;
  links: ProfileLink[];
  helpedCount: number;
  trailsPublished: number;
  answers: number;
  recommendations: MentorRecommendation[];
}
