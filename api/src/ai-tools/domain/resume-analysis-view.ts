export interface AnalysisFacts<TSuggestion> {
  id: string;
  score: number;
  suggestions: TSuggestion[];
  createdAt: Date;
}

export interface AnalysisView<TSuggestion> {
  id: string;
  score: number;
  suggestions: TSuggestion[];
  createdAt: string;
}

export function analysisView<TSuggestion>(
  facts: AnalysisFacts<TSuggestion>,
): AnalysisView<TSuggestion> {
  return {
    id: facts.id,
    score: facts.score,
    suggestions: facts.suggestions,
    createdAt: facts.createdAt.toISOString(),
  };
}

interface ResumeFacts<TSuggestion, TGap, TJobMatch, TCheck> {
  id: string;
  score: number;
  verdict: string | null;
  suggestions: TSuggestion[];
  gaps: TGap[];
  jobMatch: TJobMatch | null;
  atsChecks: TCheck[];
  withJobDescription: boolean | null;
  createdAt: Date;
}

export function resumeAnalysisView<TSuggestion, TGap, TJobMatch, TCheck>(
  facts: ResumeFacts<TSuggestion, TGap, TJobMatch, TCheck>,
  previousScore: number | null,
) {
  return {
    id: facts.id,
    score: facts.score,
    verdict: facts.verdict,
    suggestions: facts.suggestions,
    gaps: facts.gaps,
    jobMatch: facts.jobMatch,
    atsChecks: facts.atsChecks,
    previousScore,
    withJobDescription: facts.withJobDescription ?? false,
    createdAt: facts.createdAt.toISOString(),
  };
}
