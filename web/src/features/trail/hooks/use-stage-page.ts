import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { summaryKeys } from '@/features/shell';
import { isNotFoundError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import type { StageDetails } from '../interfaces/stage.interface';
import { stageQueryOptions, trailKeys } from '../services/trail.queries';
import { trailService } from '../services/trail.service';

export type StageResourceTab = 'materials' | 'certifications';

export interface StageActions {
  tab: StageResourceTab;
  selectTab: (tab: StageResourceTab) => void;
  toggleHelped: () => void;
  helpedPending: boolean;
  sendReport: () => void;
  reportPending: boolean;
}

export type StagePageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'notFound' }
  | { status: 'success'; stage: StageDetails; actions: StageActions };

export function useStagePage(stageId: string): StagePageState {
  const { t } = useTranslation('trail');
  const toast = useToast();
  const queryClient = useQueryClient();
  const query = useQuery(stageQueryOptions(stageId));
  const notFound = query.isError && isNotFoundError(query.error);
  useEffect(() => {
    if (!notFound) return;
    void queryClient.invalidateQueries({ queryKey: trailKeys.all });
    void queryClient.invalidateQueries({ queryKey: summaryKeys.all });
  }, [notFound, queryClient]);
  const [tab, setTab] = useState<StageResourceTab>('materials');

  const refresh = () => queryClient.invalidateQueries({ queryKey: trailKeys.stage(stageId) });
  const helped = useMutation({
    mutationFn: (value: boolean) => trailService.setHelped(stageId, value),
    onSuccess: refresh,
    onError: () => {
      toast.error(t('stageDetails.recommendation.helpedError'));
    },
  });
  const report = useMutation({
    mutationFn: () => trailService.report(stageId),
    onSuccess: async () => {
      toast.success(t('stageDetails.recommendation.reportSent'));
      await refresh();
    },
    onError: () => {
      toast.error(t('stageDetails.recommendation.reportError'));
    },
  });

  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    if (isNotFoundError(query.error)) return { status: 'notFound' };
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  const stage = query.data;
  return {
    status: 'success',
    stage,
    actions: {
      tab,
      selectTab: setTab,
      toggleHelped: () => {
        helped.mutate(!stage.recommendation?.helpedByMe);
      },
      helpedPending: helped.isPending,
      sendReport: () => {
        report.mutate();
      },
      reportPending: report.isPending,
    },
  };
}
