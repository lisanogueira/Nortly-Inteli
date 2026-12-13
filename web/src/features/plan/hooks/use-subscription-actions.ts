import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { PlanOverview } from '../interfaces/plan.interface';
import { planService } from '../services/plan.service';
import { useLongDate } from './use-long-date';
import { usePlanSync } from './use-plan-sync';

export type SubscriptionDialog = 'none' | 'manage' | 'cancel';

export function useSubscriptionActions() {
  const { t } = useTranslation('plan');
  const toast = useToast();
  const longDate = useLongDate();
  const syncPlan = usePlanSync();
  const [dialog, setDialog] = useState<SubscriptionDialog>('none');
  const cancel = useMutation({
    mutationFn: () => planService.cancel(),
    onSuccess: (plan: PlanOverview) => {
      syncPlan(plan);
      setDialog('none');
      toast.success(t('cancel.done', { date: longDate(plan.subscription.renewsAt) }));
    },
    onError: () => {
      toast.error(t('cancel.error'));
    },
  });
  const resume = useMutation({
    mutationFn: () => planService.resume(),
    onSuccess: (plan: PlanOverview) => {
      syncPlan(plan);
      setDialog('none');
      toast.success(t('manage.resumed'));
    },
    onError: () => {
      toast.error(t('manage.resumeError'));
    },
  });
  return {
    dialog,
    canceling: cancel.isPending,
    resuming: resume.isPending,
    openManage: () => {
      setDialog('manage');
    },
    openCancel: () => {
      setDialog('cancel');
    },
    closeDialog: () => {
      setDialog('none');
    },
    confirmCancel: () => {
      cancel.mutate();
    },
    resumeRenewal: () => {
      resume.mutate();
    },
  };
}

export type SubscriptionActions = ReturnType<typeof useSubscriptionActions>;
