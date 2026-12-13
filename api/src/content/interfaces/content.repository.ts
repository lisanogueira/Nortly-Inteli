import type { Tx } from '../../database/tx';

export interface TaskOutline {
  id: string;
  lineageId: string;
  stageId: string;
  position: number;
  title: string;
  headline: string;
  xp: number;
  minutes: number;
  mentorId: string | null;
}
export interface StageOutline {
  id: string;
  lineageId: string;
  careerId: string;
  index: number;
  title: string;
  description: string;
  tasks: TaskOutline[];
}
export interface CareerOutline {
  id: string;
  name: string;
  published: boolean;
  summary: string;
  dayToDay: string[];
  totalStages: number;
  revisionId: string | null;
  stages: StageOutline[];
}
export interface QuizOption {
  id: string;
  label: string;
}
export interface QuizQuestion {
  id: string;
  prompt: string;
  options: QuizOption[];
  correctOptionId: string;
  explanation: string;
}
export interface TaskContent extends TaskOutline {
  careerId: string;
  topic: string;
  readingMinutes: number;
  reading: string[];
  mentorName: string | null;
  questions: QuizQuestion[];
}
export interface StageMaterial {
  id: string;
  title: string;
  kind: 'video' | 'course' | 'article';
  durationMinutes: number;
  source: string;
  price: 'free' | 'paid';
  affiliate: boolean;
  url: string;
}
export interface StageCertification {
  id: string;
  name: string;
  issuer: string;
  price: 'free' | 'paid';
  url: string;
}
export interface StageRecommendationContent {
  id: string;
  mentorId: string;
  mentorName: string;
  materialTitle: string;
  quote: string;
}
export interface StageResources {
  materials: StageMaterial[];
  certifications: StageCertification[];
  recommendation: StageRecommendationContent | null;
}
export interface DiscoveryOptionContent {
  id: string;
  label: string;
  weights: Record<string, number>;
}
export interface DiscoveryQuestionContent {
  id: string;
  prompt: string;
  options: DiscoveryOptionContent[];
}
export interface ContentRepository {
  listCareers(tx: Tx): Promise<CareerOutline[]>;
  findCareer(tx: Tx, careerId: string): Promise<CareerOutline | null>;
  findTask(tx: Tx, taskId: string): Promise<TaskContent | null>;
  findStageResources(tx: Tx, stageId: string): Promise<StageResources>;
  listDiscoveryQuestions(tx: Tx): Promise<DiscoveryQuestionContent[]>;
}

export const CONTENT_REPOSITORY = Symbol('CONTENT_REPOSITORY');
