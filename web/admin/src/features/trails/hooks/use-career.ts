import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useAdminSession } from '@admin/features/auth';
import { useToast } from '@/shared/ui/toast-context';
import { failureOf } from '../domain/failure';
import { catalogQueries } from '../services/catalog.queries';
import { catalogService } from '../services/catalog.service';

export function useCareer(careerId: string) {
  const { t } = useTranslation('adminTrails');
  const toast = useToast();
  const client = useQueryClient();
  const { session } = useAdminSession();
  const navigate = useNavigate();
  const founder = session?.role === 'founder';
  const query = useQuery({ ...catalogQueries.career(careerId), enabled: founder });
  const newDraft = useMutation({
    mutationFn: (fromRevisionId?: string) => catalogService.createDraft(careerId, fromRevisionId),
    onSuccess: (draft) => {
      void client.invalidateQueries({ queryKey: ['admin-trails', 'catalog'] });
      void client.invalidateQueries({ queryKey: ['admin-audit'] });
      toast.success(t('draftCreated'));
      void navigate({ to: '/trilhas/rascunhos/$draftId', params: { draftId: draft.id } });
    },
    onError: (error) => {
      toast.error(t(`failures.${failureOf(error).key}`));
    },
  });
  return { founder, query, newDraft };
}
