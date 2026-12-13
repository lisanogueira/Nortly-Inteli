import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toApiError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import { mentorsQueries } from '../services/mentors.queries';
import { mentorsService } from '../services/mentors.service';
import { mentorFormSchema, type MentorForm } from '../schemas/mentor.schema';
import type {
  MentorDecisionBody,
  MentorDetail,
  MentorFailure,
} from '../interfaces/mentor.interface';
import { useUndoAvailability } from './use-undo-availability';

const minimumReason = 8;

function failureOf(error: unknown): MentorFailure {
  const { status } = toApiError(error);
  if (status === 403) return 'forbidden';
  if (status === 409) return 'conflict';
  if (status === 422) return 'invalid';
  return 'failure';
}

export function useMentorDetail(userId: string) {
  const { t } = useTranslation('adminMentors');
  const toast = useToast();
  const client = useQueryClient();
  const query = useQuery(mentorsQueries.detail(userId));
  const [dialog, setDialog] = useState<'verified' | 'refused' | null>(null);
  const [failure, setFailure] = useState<MentorFailure | null>(null);
  const form = useForm<MentorForm>({
    resolver: zodResolver(mentorFormSchema),
    defaultValues: {
      linkedinMatches: false,
      roleConfirmed: false,
      motivationAdequate: false,
      reason: '',
    },
  });
  const applied = (detail: MentorDetail) => {
    client.setQueryData(mentorsQueries.detail(userId).queryKey, detail);
    void client.invalidateQueries({ queryKey: ['admin-mentors', 'list'] });
    void client.invalidateQueries({ queryKey: ['admin-audit'] });
    setFailure(null);
  };
  const failed = (error: unknown) => {
    const kind = failureOf(error);
    setFailure(kind);
    if (kind === 'conflict') {
      setDialog(null);
      void query.refetch();
    }
    toast.error(t(`failures.${kind}`));
  };
  const decision = useMutation({
    mutationFn: (body: MentorDecisionBody) => mentorsService.decide(userId, body),
    onSuccess: (detail) => {
      setDialog(null);
      applied(detail);
      toast.success(t('saved'));
    },
    onError: failed,
  });
  const undoMutation = useMutation({
    mutationFn: (input: { decisionId: string; version: number }) =>
      mentorsService.undo(userId, input.decisionId, input.version),
    onSuccess: (detail) => {
      applied(detail);
      toast.success(t('undone'));
    },
    onError: failed,
  });
  const submit = form.handleSubmit((values) => {
    if (!dialog || !query.data) return;
    const reason = values.reason.trim();
    const checklist = {
      linkedinMatches: values.linkedinMatches,
      roleConfirmed: values.roleConfirmed,
      motivationAdequate: values.motivationAdequate,
    };
    if (dialog === 'refused' || reason.length > 0) {
      if (reason.length < minimumReason) {
        form.setError('reason', { message: 'too_short' });
        return;
      }
    }
    decision.mutate(
      dialog === 'refused'
        ? { decision: 'refused', reason, checklist, version: query.data.version }
        : {
            decision: 'verified',
            checklist,
            version: query.data.version,
            ...(reason ? { reason } : {}),
          },
    );
  });
  const undo = () => {
    if (query.data?.undo)
      undoMutation.mutate({ decisionId: query.data.undo.decisionId, version: query.data.version });
  };
  const checks = useWatch({ control: form.control, name: ['linkedinMatches', 'roleConfirmed'] });
  const canUndo = useUndoAvailability(query.data?.undo?.until ?? null);
  return {
    query,
    form,
    dialog,
    setDialog,
    failure,
    pending: decision.isPending,
    undoPending: undoMutation.isPending,
    submit,
    undo,
    canUndo,
    canApprove: checks.every(Boolean),
  };
}
