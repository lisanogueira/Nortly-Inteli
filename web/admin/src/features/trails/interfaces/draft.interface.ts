export interface DraftOption {
  label: string;
  correct: boolean;
}

export interface DraftQuestion {
  prompt: string;
  explanation: string;
  options: DraftOption[];
}

export interface DraftTask {
  originId?: string | null | undefined;
  title: string;
  topic: string;
  headline: string;
  xp: number;
  minutes: number;
  readingMinutes: number;
  reading: string[];
  mentorId: string | null;
  questions: DraftQuestion[];
}

export type MaterialKind = 'video' | 'course' | 'article';
export type Price = 'free' | 'paid';

export interface DraftMaterial {
  title: string;
  kind: MaterialKind;
  durationMinutes: number;
  source: string;
  price: Price;
  affiliate: boolean;
  url: string;
  partnerId: string | null;
}

export interface DraftCertification {
  name: string;
  issuer: string;
  price: Price;
  url: string;
}

export interface DraftRecommendation {
  mentorId: string;
  materialTitle: string;
  quote: string;
}

export interface DraftStage {
  originId?: string | null | undefined;
  title: string;
  description: string;
  tasks: DraftTask[];
  materials: DraftMaterial[];
  certifications: DraftCertification[];
  recommendation: DraftRecommendation | null;
}

export interface DraftDocument {
  summary: string;
  dayToDay: string[];
  stages: DraftStage[];
}

export interface DraftIssue {
  path: (string | number)[];
  code: string;
  message: string;
}

export interface DraftView {
  id: string;
  careerId: string;
  basedOnRevisionId: string | null;
  sourceMentorTrailId: string | null;
  content: DraftDocument;
  version: number;
  updatedAt: string;
  updatedBy: { id: string; name: string | null };
  issues: DraftIssue[];
}

export interface PreviewQuestion {
  prompt: string;
  explanation: string | null;
  options: string[];
}

export interface PreviewTask {
  number: number;
  title: string;
  xp: number | null;
  reading: string[];
  questions: PreviewQuestion[];
}

export interface PreviewStage {
  number: number;
  title: string;
  description: string;
  tasks: PreviewTask[];
}

export interface CareerPreview {
  summary: string;
  stages: PreviewStage[];
}
