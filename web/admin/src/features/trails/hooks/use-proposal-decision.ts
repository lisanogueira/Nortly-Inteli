import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import { failureOf } from '../domain/failure';
import { proposalsQueries } from '../services/proposals.queries';
import { proposalsService } from '../services/proposals.service';
import { proposalFormSchema, type ProposalForm } from '../schemas/proposal.schema';
import type {
  ProposalDecision,
  ProposalDecisionBody,
  ProposalDetail,
} from '../interfaces/proposal.interface';
import { useUndoAvailability } from './use-undo-availability';

const minimumMessage = 8;

export function useProposalDecision(proposalId: string) {
  const { t } = useTranslation('adminTrails');
  const toast = useToast();
  const client = useQueryClient();
  const query = useQuery(proposalsQueries.detail(proposalId));
  const [dialog, setDialog] = useState<ProposalDecision | null>(null);
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const form = useForm<ProposalForm>({
    resolver: zodResolver(proposalFormSchema),
    defaultValues: { message: '' },
  });
  const applied = (detail: ProposalDetail) => {
    client.setQueryData(proposalsQueries.detail(proposalId).queryKey, detail);
    void client.invalidateQueries({ queryKey: ['admin-trails', 'proposals', 'list'] });
    void client.invalidateQueries({ queryKey: ['admin-audit'] });
    setFailureKey(null);
  };
  const failed = (error: unknown) => {
    const failure = failureOf(error);
    setFailureKey(failure.key);
    if (failure.kind === 'conflict') void query.refetch();
    toast.error(t(`failures.${failure.key}`));
  };
  const decision = useMutation({
    mutationFn: (body: ProposalDecisionBody) => proposalsService.decide(proposalId, body),
    onSuccess: (detail) => {
      setDialog(null);
      form.reset({ message: '' });
      applied(detail);
      toast.success(t('proposalSaved'));
    },
    onError: failed,
  });
  const undoMutation = useMutation({
    mutationFn: (input: { decisionId: string; version: number }) =>
      proposalsService.undo(proposalId, input.decisionId, input.version),
    onSuccess: (detail) => {
      applied(detail);
      toast.success(t('proposalUndone'));
    },
    onError: failed,
  });
  const openDialog = (value: ProposalDecision | null) => {
    setFailureKey(null);
    setDialog(value);
  };
  const submit = form.handleSubmit((values) => {
    if (!dialog || !query.data) return;
    const message = values.message.trim();
    const version = query.data.version;
    if (dialog === 'approved') {
      if (message.length > 0 && message.length < minimumMessage) {
        form.setError('message', { message: 'too_short' });
        return;
      }
      decision.mutate({ decision: 'approved', version, ...(message ? { message } : {}) });
      return;
    }
    if (message.length < minimumMessage) {
      form.setError('message', { message: 'too_short' });
      return;
    }
    decision.mutate({ decision: dialog, message, version });
  });
  const undo = () => {
    if (query.data?.undo)
      undoMutation.mutate({ decisionId: query.data.undo.decisionId, version: query.data.version });
  };
  const canUndo = useUndoAvailability(query.data?.undo?.until ?? null);
  return {
    query,
    form,
    dialog,
    setDialog: openDialog,
    failureKey,
    pending: decision.isPending,
    undoPending: undoMutation.isPending,
    submit,
    undo,
    canUndo,
  };
}
