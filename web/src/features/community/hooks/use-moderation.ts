import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { BlockTarget, ReportReason, ReportTarget } from '../interfaces/moderation.interface';
import { reportFormSchema, type ReportFormValues } from '../schemas/community-forms.schema';
import { communityKeys } from '../services/community.queries';
import { communityService } from '../services/community.service';

export interface ModerationOptions {
  onReported?: (target: ReportTarget) => void;
  onBlocked?: (target: BlockTarget) => void;
}

export interface ModerationView {
  report: {
    target: ReportTarget | null;
    reason: ReportReason | undefined;
    error: string | undefined;
    sending: boolean;
    open: (target: ReportTarget) => void;
    select: (reason: ReportReason) => void;
    submit: () => void;
    close: () => void;
  };
  block: {
    target: BlockTarget | null;
    sending: boolean;
    open: (target: BlockTarget) => void;
    confirm: () => void;
    close: () => void;
  };
}

export function useModeration(options: ModerationOptions = {}): ModerationView {
  const { t } = useTranslation('community');
  const toast = useToast();
  const queryClient = useQueryClient();
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [blockTarget, setBlockTarget] = useState<BlockTarget | null>(null);
  const form = useForm<ReportFormValues>({ resolver: zodResolver(reportFormSchema) });

  const reason = useWatch({ control: form.control, name: 'reason' });
  const report = useMutation({
    mutationFn: ({ target, reason }: { target: ReportTarget; reason: ReportReason }) =>
      communityService.report({ targetType: target.type, targetId: target.id, reason }),
    onSuccess: (_, { target }) => {
      toast.success(t('report.success'));
      setReportTarget(null);
      form.reset();
      options.onReported?.(target);
      void queryClient.invalidateQueries({ queryKey: communityKeys.all });
    },
    onError: () => {
      toast.error(t('report.error'));
    },
  });

  const block = useMutation({
    mutationFn: (target: BlockTarget) => communityService.block(target.id),
    onSuccess: (_, target) => {
      toast.success(t('block.success', { name: target.name }));
      setBlockTarget(null);
      options.onBlocked?.(target);
      void queryClient.invalidateQueries({ queryKey: communityKeys.all });
    },
    onError: () => {
      toast.error(t('block.error'));
    },
  });

  return {
    report: {
      target: reportTarget,
      reason,
      error: form.formState.errors.reason?.message,
      sending: report.isPending,
      open: (target) => {
        form.reset();
        setReportTarget(target);
      },
      select: (reason) => {
        form.setValue('reason', reason, { shouldValidate: true });
      },
      submit: () => {
        void form.handleSubmit(({ reason }) => {
          if (reportTarget) report.mutate({ target: reportTarget, reason });
        })();
      },
      close: () => {
        setReportTarget(null);
      },
    },
    block: {
      target: blockTarget,
      sending: block.isPending,
      open: setBlockTarget,
      confirm: () => {
        if (blockTarget) block.mutate(blockTarget);
      },
      close: () => {
        setBlockTarget(null);
      },
    },
  };
}
