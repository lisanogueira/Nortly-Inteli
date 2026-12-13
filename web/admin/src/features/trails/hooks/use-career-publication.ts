import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useStepUp } from '@admin/features/auth';
import { useToast } from '@/shared/ui/toast-context';
import { failureOf } from '../domain/failure';
import { catalogService } from '../services/catalog.service';
import { unpublishFormSchema, type UnpublishForm } from '../schemas/catalog.schema';

export function useCareerPublication(careerId: string) {
  const { t } = useTranslation('adminTrails');
  const toast = useToast();
  const client = useQueryClient();
  const stepUp = useStepUp();
  const [unpublishing, setUnpublishing] = useState(false);
  const form = useForm<UnpublishForm>({
    resolver: zodResolver(unpublishFormSchema),
    defaultValues: { reason: '' },
  });
  const done = (message: string) => {
    void client.invalidateQueries({ queryKey: ['admin-trails', 'catalog'] });
    void client.invalidateQueries({ queryKey: ['admin-audit'] });
    toast.success(message);
  };
  const failed = (error: unknown) => {
    if (error instanceof Error && error.message === 'step_up_cancelled') return;
    toast.error(t(`failures.${failureOf(error).key}`));
  };
  const unpublish = useMutation({
    mutationFn: (values: UnpublishForm) =>
      stepUp.run((key) => catalogService.unpublish(careerId, values.reason, key)),
    onSuccess: () => {
      setUnpublishing(false);
      form.reset({ reason: '' });
      done(t('unpublished'));
    },
    onError: failed,
  });
  const republish = useMutation({
    mutationFn: () => stepUp.run((key) => catalogService.republish(careerId, key)),
    onSuccess: () => {
      done(t('republished'));
    },
    onError: failed,
  });
  return {
    stepUp,
    unpublishing,
    setUnpublishing,
    form,
    unpublishPending: unpublish.isPending,
    republishPending: republish.isPending,
    submitUnpublish: form.handleSubmit((values) => {
      unpublish.mutate(values);
    }),
    republish: () => {
      republish.mutate();
    },
  };
}
