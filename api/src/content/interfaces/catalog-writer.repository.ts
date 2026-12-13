import type { Tx } from '../../database/tx';

export interface NewRevisionRow {
  id: string;
  careerId: string;
  number: number;
  summary: string;
  dayToDay: string[];
  totalStages: number;
  basedOnRevisionId: string | null;
  sourceMentorTrailId: string | null;
  publishedBy: string;
  publishedAt: Date;
}

export interface WriterStageRow {
  id: string;
  lineageId: string;
  careerId: string;
  revisionId: string;
  index: number;
  title: string;
  description: string;
}

export interface WriterTaskRow {
  id: string;
  lineageId: string;
  stageId: string;
  position: number;
  title: string;
  topic: string;
  headline: string;
  xp: number;
  minutes: number;
  readingMinutes: number;
  reading: string[];
  mentorId: string | null;
}

export interface WriterQuestionRow {
  id: string;
  taskId: string;
  position: number;
  prompt: string;
  correctOptionId: string;
  explanation: string;
}

export interface WriterOptionRow {
  id: string;
  questionId: string;
  position: number;
  label: string;
}

export interface WriterMaterialRow {
  id: string;
  stageId: string;
  position: number;
  title: string;
  kind: 'video' | 'course' | 'article';
  durationMinutes: number;
  source: string;
  price: 'free' | 'paid';
  affiliate: boolean;
  url: string;
  partnerId: string | null;
}

export interface WriterCertificationRow {
  id: string;
  stageId: string;
  position: number;
  name: string;
  issuer: string;
  price: 'free' | 'paid';
  url: string;
}

export interface WriterRecommendationRow {
  id: string;
  stageId: string;
  mentorId: string;
  materialTitle: string;
  quote: string;
}

export interface WriterContent {
  stages: WriterStageRow[];
  tasks: WriterTaskRow[];
  questions: WriterQuestionRow[];
  options: WriterOptionRow[];
  materials: WriterMaterialRow[];
  certifications: WriterCertificationRow[];
  recommendations: WriterRecommendationRow[];
}

export interface PreviousRevision {
  id: string;
  number: number;
}

export interface CatalogWriterRepository {
  lockCareer(tx: Tx, careerId: string): Promise<void>;
  currentRevision(tx: Tx, careerId: string): Promise<PreviousRevision | null>;
  lastRevisionNumber(tx: Tx, careerId: string): Promise<number>;
  existingUserIds(tx: Tx, ids: readonly string[]): Promise<Set<string>>;
  insertRevision(tx: Tx, revision: NewRevisionRow): Promise<void>;
  insertContent(tx: Tx, content: WriterContent): Promise<void>;
  makeCurrent(tx: Tx, revision: NewRevisionRow, previous: PreviousRevision | null): Promise<void>;
  carryRecommendationState(tx: Tx, fromRevisionId: string, toRevisionId: string): Promise<void>;
}

export const CATALOG_WRITER_REPOSITORY = Symbol('CATALOG_WRITER_REPOSITORY');
