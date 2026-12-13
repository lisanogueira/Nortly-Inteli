import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { ResumeAnalysis } from '../interfaces/ai-tools.interface';
import { latestResumeQueryOptions } from '../services/ai-tools.queries';

export type ResumeResultPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'empty' }
  | {
      status: 'success';
      analysis: ResumeAnalysis;
      summary: ScoreSummary;
      evolution: string | null;
    };

const highScore = 85;
const lowScore = 60;

export interface ScoreSummary {
  title: string;
  body: string;
}

export function useScoreSummary() {
  const { t } = useTranslation('aiTools');
  return (score: number, suggestionCount: number): ScoreSummary => {
    if (score >= highScore) {
      return {
        title: t('resume.result.summary.high.title'),
        body: t('resume.result.summary.high.body'),
      };
    }
    if (score < lowScore) {
      return {
        title: t('resume.result.summary.low.title'),
        body: t('resume.result.summary.low.body'),
      };
    }
    return {
      title: t('resume.result.summary.mid.title'),
      body: t('resume.result.summary.mid.body', { count: suggestionCount }),
    };
  };
}

export function useResumeResultPage(): ResumeResultPageState {
  const { t } = useTranslation('aiTools');
  const query = useQuery(latestResumeQueryOptions());
  const summarize = useScoreSummary();
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  const { analysis } = query.data;
  if (!analysis) return { status: 'empty' };
  return {
    status: 'success',
    analysis,
    summary: {
      ...summarize(analysis.score, analysis.suggestions.length),
      ...(analysis.verdict ? { title: analysis.verdict } : {}),
    },
    evolution:
      analysis.previousScore === null
        ? null
        : t('resume.result.evolution', {
            previous: analysis.previousScore,
            score: analysis.score,
          }),
  };
}
