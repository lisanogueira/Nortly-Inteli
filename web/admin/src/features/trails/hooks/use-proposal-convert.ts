import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useAdminSession, useStepUp } from '@admin/features/auth';
import { toApiError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import { failureOf } from '../domain/failure';
import { alreadyConvertedSchema } from '../schemas/proposal.schema';
import { proposalsService } from '../services/proposals.service';

export function useProposalConvert(proposalId: string) {
  const { t } = useTranslation('adminTrails');
  const toast = useToast();
  const client = useQueryClient();
  const navigate = useNavigate();
  const stepUp = useStepUp();
  const { session } = useAdminSession();
  const openDraft = (draftId: string) => {
    void navigate({ to: '/trilhas/rascunhos/$draftId', params: { draftId } });
  };
  const mutation = useMutation({
    mutationFn: (version: number) =>
      stepUp.run((key) => proposalsService.convert(proposalId, version, key)),
    onSuccess: (draft) => {
      void client.invalidateQueries({ queryKey: ['admin-trails'] });
      void client.invalidateQueries({ queryKey: ['admin-audit'] });
      toast.success(t('converted'));
      openDraft(draft.id);
    },
    onError: (error) => {
      if (error instanceof Error && error.message === 'step_up_cancelled') return;
      const failure = failureOf(error);
      const existing = alreadyConvertedSchema.safeParse(toApiError(error).details);
      if (failure.key === 'already_converted' && existing.success) {
        void client.invalidateQueries({ queryKey: ['admin-trails'] });
        openDraft(existing.data.draftId);
        return;
      }
      toast.error(t(`failures.${failure.key}`));
    },
  });
  return {
    founder: session?.role === 'founder',
    stepUp,
    pending: mutation.isPending,
    convert: (version: number) => {
      mutation.mutate(version);
    },
    openDraft,
  };
}
