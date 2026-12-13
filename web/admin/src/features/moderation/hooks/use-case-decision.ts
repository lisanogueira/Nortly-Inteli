import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import { failureOf } from '../domain/failure';
import { casesQueries } from '../services/cases.queries';
import { casesService } from '../services/cases.service';
import { caseDecisionFormSchema, type CaseDecisionForm } from '../schemas/case.schema';
import type { CaseDecisionBody, CaseDetail } from '../interfaces/case.interface';
import { useUndoAvailability } from './use-undo-availability';

function bodyOf(values: CaseDecisionForm, version: number): CaseDecisionBody {
  const reason = values.reason.trim();
  if (values.action === 'suspend')
    return { action: 'suspend', reason, removeContent: values.removeContent, version };
  return { action: values.action, reason, version };
}

export function useCaseDecision(item: CaseDetail) {
  const { t } = useTranslation('adminModeration');
  const toast = useToast();
  const client = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const firstAction = item.allowedActions[0] ?? 'ignore';
  const form = useForm<CaseDecisionForm>({
    resolver: zodResolver(caseDecisionFormSchema),
    defaultValues: { action: firstAction, reason: '', removeContent: false },
  });
  const applied = (detail: CaseDetail) => {
    client.setQueryData(casesQueries.detail(item.id).queryKey, detail);
    void client.invalidateQueries({ queryKey: ['admin-cases', 'list'] });
    void client.invalidateQueries({ queryKey: ['admin-audit'] });
    void client.invalidateQueries({ queryKey: ['admin-users'] });
    setFailureKey(null);
  };
  const failed = (error: unknown) => {
    const failure = failureOf(error);
    setFailureKey(failure.key);
    setConfirming(false);
    if (failure.kind === 'conflict' || failure.key === 'action_not_allowed')
      void client.invalidateQueries({ queryKey: casesQueries.detail(item.id).queryKey });
    toast.error(t(`failures.${failure.key}`));
  };
  const decision = useMutation({
    mutationFn: (body: CaseDecisionBody) => casesService.decide(item.id, body),
    onSuccess: (detail) => {
      setConfirming(false);
      form.reset({
        action: detail.allowedActions[0] ?? 'ignore',
        reason: '',
        removeContent: false,
      });
      applied(detail);
      toast.success(t('saved'));
    },
    onError: failed,
  });
  const undoMutation = useMutation({
    mutationFn: (input: { decisionId: string; version: number }) =>
      casesService.undo(item.id, input.decisionId, input.version),
    onSuccess: (detail) => {
      applied(detail);
      toast.success(t('undone'));
    },
    onError: failed,
  });
  const prepare = form.handleSubmit(() => {
    setFailureKey(null);
    setConfirming(true);
  });
  const confirm = () => {
    decision.mutate(bodyOf(form.getValues(), item.version));
  };
  const undo = () => {
    if (item.undo) undoMutation.mutate({ decisionId: item.undo.decisionId, version: item.version });
  };
  const canUndo = useUndoAvailability(item.undo?.until ?? null);
  return {
    form,
    confirming,
    setConfirming,
    failureKey,
    pending: decision.isPending,
    undoPending: undoMutation.isPending,
    prepare,
    confirm,
    undo,
    canUndo,
  };
}
