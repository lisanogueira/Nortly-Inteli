import type { Tx } from '../../database/tx';
import type { AtsCheck } from './ats-check';
import type { JobMatch, ResumeGap, ResumeSuggestion } from './resume-analyzer';

export interface ResumeAnalysisRecord {
  id: string;
  userId: string;
  score: number;
  suggestions: ResumeSuggestion[];
  verdict: string | null;
  gaps: ResumeGap[];
  jobMatch: JobMatch | null;
  atsChecks: AtsCheck[];
  modelId: string | null;
  careerId: string | null;
  withJobDescription: boolean | null;
  createdAt: Date;
}

export interface ComparableAnalysisQuery {
  userId: string;
  careerId: string;
  withJobDescription: boolean;
  before: Date;
}

export interface ResumeAnalysisRepository {
  create(tx: Tx, record: ResumeAnalysisRecord): Promise<void>;
  latest(tx: Tx, userId: string): Promise<ResumeAnalysisRecord | null>;
  previousComparable(tx: Tx, query: ComparableAnalysisQuery): Promise<ResumeAnalysisRecord | null>;
  count(tx: Tx, userId: string): Promise<number>;
  deleteAll(tx: Tx, userId: string): Promise<void>;
}

export const RESUME_ANALYSIS_REPOSITORY = Symbol('RESUME_ANALYSIS_REPOSITORY');
