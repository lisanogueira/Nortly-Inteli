import type { PlanTier } from '@/features/auth';

export type AiTool = 'resume' | 'interview';

export type SuggestionPriority = 'high' | 'medium' | 'low';

export interface ToolUsage {
  used: number;
  remaining: number;
}

export interface AiUsage {
  tier: PlanTier;
  limit: number;
  resume: ToolUsage;
  interview: ToolUsage;
}

export interface AiSuggestion {
  id: string;
  priority: SuggestionPriority;
  title: string;
  body: string;
}

export interface ResumeSuggestion extends AiSuggestion {
  quote: string | null;
  rewrite: string | null;
}

export interface ResumeGap {
  skill: string;
  stageId: string | null;
}

export interface TermToAdopt {
  from: string;
  to: string;
}

export interface JobMatch {
  keywordCoverage: number;
  missingRequired: string[];
  termsToAdopt: TermToAdopt[];
}

export type AtsCheckId = 'email' | 'phone' | 'sections' | 'length';

export interface AtsCheck {
  id: AtsCheckId;
  ok: boolean;
  message: string;
}

export interface ResumeAnalysis {
  id: string;
  score: number;
  verdict: string | null;
  suggestions: ResumeSuggestion[];
  gaps: ResumeGap[];
  jobMatch: JobMatch | null;
  atsChecks: AtsCheck[];
  previousScore: number | null;
  withJobDescription: boolean;
  createdAt: string;
}

export interface LatestResumeAnalysis {
  analysis: ResumeAnalysis | null;
}

export interface ResumeAnalysisRequest {
  file: File | null;
  text: string | null;
  github: string | null;
  linkedinFile: File | null;
  linkedinText: string | null;
  jobDescription: string | null;
}

export interface InterviewQuestion {
  id: string;
  prompt: string;
}

export interface InterviewSession {
  id: string;
  questions: InterviewQuestion[];
  maxAnswerSeconds: number;
  maxMinutes: number;
}

export interface InterviewAnswer {
  questionId: string;
  durationSeconds: number;
  autoSent: boolean;
  repeats: number;
}

export interface InterviewResult {
  id: string;
  score: number;
  suggestions: AiSuggestion[];
  createdAt: string;
}
