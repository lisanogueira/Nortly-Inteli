import type { Suggestion } from './suggestion';

export interface StageContext {
  id: string;
  title: string;
  description: string;
  done: boolean;
}

export interface CareerContext {
  careerId: string;
  name: string;
  summary: string;
  dayToDay: string[];
  stages: StageContext[];
}

export interface ResumeInput {
  resumeText: string;
  linkedinText: string | null;
  github: string | null;
  career: CareerContext;
  jobDescription: string | null;
}

export interface ResumeSuggestion extends Suggestion {
  quote: string | null;
  rewrite: string | null;
}

export interface ResumeGap {
  skill: string;
  stageId: string | null;
}

export interface JobMatch {
  keywordCoverage: number;
  missingRequired: string[];
  termsToAdopt: { from: string; to: string }[];
}

export interface ResumeFeedback {
  score: number;
  verdict: string;
  suggestions: ResumeSuggestion[];
  gaps: ResumeGap[];
  jobMatch: JobMatch | null;
}

export interface ResumeAnalyzer {
  readonly modelId: string;
  analyze(input: ResumeInput): Promise<ResumeFeedback>;
}

export const RESUME_ANALYZER = Symbol('RESUME_ANALYZER');
