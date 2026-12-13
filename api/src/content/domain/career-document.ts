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

export interface DraftMaterial {
  title: string;
  kind: 'video' | 'course' | 'article';
  durationMinutes: number;
  source: string;
  price: 'free' | 'paid';
  affiliate: boolean;
  url: string;
  partnerId: string | null;
}

export interface DraftCertification {
  name: string;
  issuer: string;
  price: 'free' | 'paid';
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

export interface CareerDraftDocument {
  summary: string;
  dayToDay: string[];
  stages: DraftStage[];
}

export interface DraftIssue {
  path: (string | number)[];
  code: string;
  message: string;
}
