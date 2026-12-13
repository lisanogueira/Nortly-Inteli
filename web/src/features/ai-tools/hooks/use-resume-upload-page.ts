import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState, type BaseSyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { PlanTier } from '@/features/auth';
import { summaryKeys } from '@/features/shell';
import { ApiError, isRateLimitedError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import type {
  ResumeAnalysis,
  ResumeAnalysisRequest,
  ToolUsage,
} from '../interfaces/ai-tools.interface';
import {
  aiToolsKeys,
  aiUsageQueryOptions,
  latestResumeQueryOptions,
} from '../services/ai-tools.queries';
import { aiToolsService } from '../services/ai-tools.service';
import { useElapsedSteps } from './use-elapsed-steps';
import { toAnalysisRequest, useResumeForm, type ResumeFormView } from './use-resume-form';

const processingStepMs = 900;
const processingProgress = [35, 60, 85] as const;
const processingLastStep = processingProgress.length - 1;
const unreadableCodes = new Set(['resume_unreadable', 'unsupported_file', 'file_too_large']);

export type ResumeUploadPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'limit'; tier: PlanTier; latest: ResumeAnalysis | null }
  | {
      status: 'form';
      tier: PlanTier;
      usage: ToolUsage;
      view: ResumeFormView;
      submit: (event?: BaseSyntheticEvent) => void;
    }
  | { status: 'processing'; progress: number }
  | {
      status: 'fileError';
      chooseFile: (file: File | null) => void;
      pasteText: () => void;
      close: () => void;
    };

export function useResumeUploadPage(): ResumeUploadPageState {
  const { t } = useTranslation('aiTools');
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const usage = useQuery(aiUsageQueryOptions());
  const latest = useQuery(latestResumeQueryOptions());
  const { form, view } = useResumeForm();
  const [fileFailed, setFileFailed] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const step = useElapsedSteps(startedAt, processingStepMs, processingLastStep);

  const analyze = useMutation({
    mutationFn: (request: ResumeAnalysisRequest) => aiToolsService.analyzeResume(request),
    onMutate: () => {
      setStartedAt(Date.now());
    },
    onSettled: () => {
      setStartedAt(null);
    },
    onSuccess: (analysis) => {
      queryClient.setQueryData(aiToolsKeys.latestResume(), { analysis });
      void navigate({ to: '/ia/curriculo/resultado' });
      void queryClient.invalidateQueries({ queryKey: aiToolsKeys.usage() });
      void queryClient.invalidateQueries({ queryKey: summaryKeys.all });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'ai_limit_reached') {
        void queryClient.invalidateQueries({ queryKey: aiToolsKeys.usage() });
        return;
      }
      if (error instanceof ApiError && unreadableCodes.has(error.code)) {
        setFileFailed(true);
        return;
      }
      if (error instanceof ApiError && error.code === 'ai_unavailable') {
        toast.error(t('resume.errors.unavailable'));
        return;
      }
      if (error instanceof ApiError && error.code === 'analysis_in_progress') {
        toast.error(t('resume.errors.analysisInProgress'));
        return;
      }
      if (error instanceof ApiError && error.code === 'text_too_large') {
        toast.error(t('resume.errors.textTooLarge'));
        return;
      }
      if (isRateLimitedError(error)) {
        toast.error(t('resume.errors.rateLimited'));
        return;
      }
      toast.error(t('resume.errors.generic'));
    },
  });

  if (analyze.isPending) {
    return { status: 'processing', progress: processingProgress[step] ?? processingProgress[0] };
  }
  if (usage.isPending) return { status: 'loading' };
  if (usage.isError) {
    return {
      status: 'error',
      retry: () => {
        void usage.refetch();
      },
    };
  }
  if (fileFailed) {
    return {
      status: 'fileError',
      chooseFile: (file) => {
        view.setMode('pdf');
        view.selectFile(file);
        setFileFailed(false);
      },
      pasteText: () => {
        view.setMode('text');
        setFileFailed(false);
      },
      close: () => {
        void navigate({ to: '/ia' });
      },
    };
  }
  if (usage.data.resume.remaining === 0) {
    return { status: 'limit', tier: usage.data.tier, latest: latest.data?.analysis ?? null };
  }
  return {
    status: 'form',
    tier: usage.data.tier,
    usage: usage.data.resume,
    view,
    submit: (event) => {
      void form.handleSubmit((values) => {
        analyze.mutate(toAnalysisRequest(values));
      })(event);
    },
  };
}
