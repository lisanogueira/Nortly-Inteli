import type { TrailTaskStatus } from './trail.interface';

export type MaterialKind = 'video' | 'course' | 'article';
export type MaterialPrice = 'free' | 'paid';

export interface StageTask {
  id: string;
  title: string;
  xp: number;
  minutes: number;
  status: TrailTaskStatus;
}

export interface StageMaterial {
  id: string;
  title: string;
  kind: MaterialKind;
  durationMinutes: number;
  source: string;
  price: MaterialPrice;
  affiliate: boolean;
  url: string;
}

export interface StageCertification {
  id: string;
  name: string;
  issuer: string;
  price: MaterialPrice;
  url: string;
}

export interface StageRecommendation {
  mentorName: string;
  materialTitle: string;
  quote: string;
  helpedCount: number;
  helpedByMe: boolean;
  reported: boolean;
}

export interface StageDetails {
  id: string;
  index: number;
  title: string;
  careerName: string;
  tasksDone: number;
  tasksTotal: number;
  xpSoFar: number;
  tasks: StageTask[];
  materials: StageMaterial[];
  certifications: StageCertification[];
  recommendation: StageRecommendation | null;
}
