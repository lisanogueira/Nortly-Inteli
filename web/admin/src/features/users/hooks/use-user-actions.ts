import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useStepUp } from '@admin/features/auth';
import { createIdempotencyKey } from '@admin/shared/lib/idempotency';
import { useToast } from '@/shared/ui/toast-context';
import { failureOf } from '../domain/failure';
import { usersQueries } from '../services/users.queries';
import { usersService } from '../services/users.service';
import { userActionFormSchema, type UserActionForm } from '../schemas/user.schema';
import type { AdminUserDetail, UserAction, UserActionBody } from '../interfaces/user.interface';

const criticalActions: UserAction[] = ['ban', 'delete'];

export function isCriticalAction(action: UserAction): boolean {
  return criticalActions.includes(action);
}

function bodyOf(values: UserActionForm, version: number): UserActionBody {
  const reason = values.reason.trim();
  if (values.action === 'suspend') return { action: 'suspend', days: values.days, reason, version };
  if (values.action === 'reactivate') return { action: 'reactivate', reason, version };
  if (values.action === 'ban') return { action: 'ban', reason, confirmation: 'BANIR', version };
  return { action: 'delete', reason, confirmation: 'EXCLUIR', version };
}

function defaultsFor(item: AdminUserDetail): UserActionForm {
  return { action: item.availableActions[0] ?? 'suspend', reason: '', days: 7, confirmation: '' };
}

export function useUserActions(item: AdminUserDetail) {
  const { t } = useTranslation('adminUsers');
  const toast = useToast();
  const client = useQueryClient();
  const stepUp = useStepUp();
  const [confirming, setConfirming] = useState(false);
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const form = useForm<UserActionForm>({
    resolver: zodResolver(userActionFormSchema),
    defaultValues: defaultsFor(item),
  });
  const mutation = useMutation({
    mutationFn: (values: UserActionForm) => {
      const body = bodyOf(values, item.version);
      return isCriticalAction(body.action)
        ? stepUp.run((key) => usersService.act(item.id, body, key))
        : usersService.act(item.id, body, createIdempotencyKey());
    },
    onSuccess: (detail) => {
      client.setQueryData(usersQueries.detail(item.id).queryKey, detail);
      void client.invalidateQueries({ queryKey: ['admin-users', 'list'] });
      void client.invalidateQueries({ queryKey: ['admin-audit'] });
      void client.invalidateQueries({ queryKey: ['admin-cases'] });
      setConfirming(false);
      setFailureKey(null);
      form.reset(defaultsFor(detail));
      toast.success(t('saved'));
    },
    onError: (error) => {
      if (error instanceof Error && error.message === 'step_up_cancelled') return;
      const failure = failureOf(error);
      setFailureKey(failure.key);
      setConfirming(false);
      if (failure.kind === 'conflict')
        void client.invalidateQueries({ queryKey: usersQueries.detail(item.id).queryKey });
      toast.error(t(`failures.${failure.key}`));
    },
  });
  const prepare = async () => {
    const valid = await form.trigger(['action', 'reason', 'days']);
    if (!valid) return;
    setFailureKey(null);
    setConfirming(true);
  };
  const close = () => {
    setConfirming(false);
    form.setValue('confirmation', '');
  };
  return {
    form,
    stepUp,
    confirming,
    close,
    failureKey,
    pending: mutation.isPending,
    prepare,
    submit: form.handleSubmit((values) => {
      mutation.mutate(values);
    }),
  };
}
