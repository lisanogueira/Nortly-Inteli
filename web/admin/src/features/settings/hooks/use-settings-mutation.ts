import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { createIdempotencyKey } from '@admin/shared/lib/idempotency';
import { useToast } from '@/shared/ui/toast-context';
import { failureOf } from '../domain/failure';
import { settingsKeys } from '../services/settings.queries';

interface Options<Values> {
  run: (values: Values, idempotencyKey: string) => Promise<unknown>;
  onDone?: () => void;
}

export function useSettingsMutation<Values>({ run, onDone }: Options<Values>) {
  const { t } = useTranslation('adminSettings');
  const toast = useToast();
  const client = useQueryClient();
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: (values: Values) => run(values, createIdempotencyKey()),
    onSuccess: () => {
      setFailureKey(null);
      void client.invalidateQueries({ queryKey: settingsKeys.all });
      void client.invalidateQueries({ queryKey: ['admin-audit'] });
      onDone?.();
      toast.success(t('saved'));
    },
    onError: (error) => {
      const failure = failureOf(error);
      setFailureKey(failure.key);
      if (failure.kind === 'conflict')
        void client.invalidateQueries({ queryKey: settingsKeys.all });
      toast.error(t(`failures.${failure.key}`));
    },
  });
  return {
    mutate: mutation.mutate,
    pending: mutation.isPending,
    failureKey,
    clearFailure: () => {
      setFailureKey(null);
    },
  };
}
