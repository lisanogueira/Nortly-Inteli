import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useStepUp } from '@admin/features/auth';
import { createIdempotencyKey } from '@admin/shared/lib/idempotency';
import { useToast } from '@/shared/ui/toast-context';
import { failureOf } from '../domain/failure';
import { memberReasonSchema, type MemberReasonValues } from '../schemas/team.schema';
import { teamKeys } from '../services/team.queries';
import { teamService } from '../services/team.service';
import type { TeamDialog, TeamRequest } from '../interfaces/team.interface';

function execute(request: TeamRequest, key: string): Promise<unknown> {
  if (request.kind === 'invite') return teamService.invite(request.values, key);
  if (request.kind === 'resend') return teamService.resendInvite(request.invite.id, key);
  if (request.kind === 'revoke_invite') return teamService.revokeInvite(request.invite.id, key);
  if (request.kind === 'role') return teamService.changeRole(request.member, request.role, key);
  if (request.kind === 'revoke')
    return teamService.revokeMember(request.member, request.reason, key);
  return teamService.resetMfa(request.member, request.reason, key);
}

const withoutRecentMfa: TeamRequest['kind'][] = ['resend', 'revoke_invite'];

export function useTeamActions() {
  const { t } = useTranslation('adminTeam');
  const toast = useToast();
  const client = useQueryClient();
  const stepUp = useStepUp();
  const [dialog, setDialog] = useState<TeamDialog | null>(null);
  const [failureKey, setFailureKey] = useState<string | null>(null);
  const form = useForm<MemberReasonValues>({
    resolver: zodResolver(memberReasonSchema),
    defaultValues: { reason: '' },
  });
  const close = () => {
    setDialog(null);
    form.reset();
  };
  const mutation = useMutation({
    mutationFn: (request: TeamRequest) =>
      withoutRecentMfa.includes(request.kind)
        ? execute(request, createIdempotencyKey())
        : stepUp.run((key) => execute(request, key)),
    onSuccess: () => {
      setFailureKey(null);
      void client.invalidateQueries({ queryKey: teamKeys.all });
      void client.invalidateQueries({ queryKey: ['admin-audit'] });
      close();
      toast.success(t('saved'));
    },
    onError: (error) => {
      if (error instanceof Error && error.message === 'step_up_cancelled') return;
      const failure = failureOf(error);
      setFailureKey(failure.key);
      if (failure.kind === 'conflict') {
        void client.invalidateQueries({ queryKey: teamKeys.all });
        if (failure.key === 'stale_version') close();
      }
      toast.error(t(`failures.${failure.key}`));
    },
  });
  const open = (next: TeamDialog) => {
    setFailureKey(null);
    form.reset();
    setDialog(next);
  };
  return {
    dialog,
    open,
    close,
    form,
    stepUp,
    failureKey,
    pending: mutation.isPending,
    send: (request: TeamRequest) => {
      mutation.mutate(request);
    },
    submitReason: form.handleSubmit((values) => {
      if (dialog?.kind === 'revoke' || dialog?.kind === 'mfa_reset')
        mutation.mutate({ kind: dialog.kind, member: dialog.member, reason: values.reason.trim() });
    }),
  };
}
