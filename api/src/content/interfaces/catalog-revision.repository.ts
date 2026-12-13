import type { Tx } from '../../database/tx';
import type { QuizOption } from './content.repository';

export type RevisionStatus = 'published' | 'superseded';
export interface RevisionOutline {
  id: string;
  careerId: string;
  number: number;
  summary: string;
  dayToDay: string[];
  totalStages: number;
  status: RevisionStatus;
  basedOnRevisionId: string | null;
  sourceMentorTrailId: string | null;
  publishedBy: string | null;
  publishedAt: Date;
}
export interface RevisionContentQuestion {
  id: string;
  prompt: string;
  explanation: string;
  correctOptionId: string;
  options: QuizOption[];
}
export interface RevisionContentTask {
  id: string;
  title: string;
  topic: string;
  headline: string;
  xp: number;
  minutes: number;
  readingMinutes: number;
  reading: string[];
  mentorId: string | null;
  questions: RevisionContentQuestion[];
}
export interface RevisionContentMaterial {
  title: string;
  kind: 'video' | 'course' | 'article';
  durationMinutes: number;
  source: string;
  price: 'free' | 'paid';
  affiliate: boolean;
  url: string;
  partnerId: string | null;
}
export interface RevisionContentStage {
  id: string;
  title: string;
  description: string;
  tasks: RevisionContentTask[];
  materials: RevisionContentMaterial[];
  certifications: { name: string; issuer: string; price: 'free' | 'paid'; url: string }[];
  recommendation: { mentorId: string; materialTitle: string; quote: string } | null;
}
export interface RevisionContent {
  revisionId: string;
  careerId: string;
  summary: string;
  dayToDay: string[];
  stages: RevisionContentStage[];
}

export interface OriginLineage {
  stages: ReadonlyMap<string, string>;
  tasks: ReadonlyMap<string, string>;
}

export interface CatalogRevisionRepository {
  findRevision(tx: Tx, revisionId: string): Promise<RevisionOutline | null>;
  listRevisions(tx: Tx, careerId: string): Promise<RevisionOutline[]>;
  findRevisionContent(tx: Tx, revisionId: string): Promise<RevisionContent | null>;
  lineageOf(tx: Tx, revisionId: string): Promise<OriginLineage>;
}

export const CATALOG_REVISION_REPOSITORY = Symbol('CATALOG_REVISION_REPOSITORY');
