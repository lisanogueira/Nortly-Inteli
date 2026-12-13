export interface SeedQuestion {
  id: string;
  prompt: string;
  labels: string[];
  correctIndex: number;
  explanation: string;
}

export interface SeedTask {
  id: string;
  title: string;
  topic: string;
  headline: string;
  xp: number;
  minutes: number;
  readingMinutes: number;
  reading: string[];
  mentored: boolean;
  questions: SeedQuestion[];
}

export interface SeedStage {
  id: string;
  title: string;
  description: string;
}

export interface SeedCareer {
  id: string;
  name: string;
  published: boolean;
  summary: string;
  dayToDay: string[];
  totalStages: number;
  stages: SeedStage[];
}

export interface SeedMaterial {
  id: string;
  title: string;
  kind: 'video' | 'course' | 'article';
  durationMinutes: number;
  source: string;
  price: 'free' | 'paid';
  affiliate: boolean;
  url: string;
}

export interface SeedCertification {
  id: string;
  name: string;
  issuer: string;
  price: 'free' | 'paid';
  url: string;
}

export interface SeedResources {
  materials: SeedMaterial[];
  certifications: SeedCertification[];
  recommendation: { materialTitle: string; quote: string };
}
