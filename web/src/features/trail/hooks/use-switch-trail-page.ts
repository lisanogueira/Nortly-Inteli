import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isNotFoundError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import type { TrailCareer } from '../interfaces/trail.interface';
import { trailCareersQueryOptions } from '../services/trail.queries';
import { trailService } from '../services/trail.service';

export type SwitchTrailPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'empty' }
  | {
      status: 'success';
      careers: TrailCareer[];
      pending: TrailCareer | null;
      choose: (careerId: string) => void;
      cancel: () => void;
      confirm: () => void;
      switching: boolean;
    };

export function useSwitchTrailPage(): SwitchTrailPageState {
  const { t } = useTranslation('trail');
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const query = useQuery(trailCareersQueryOptions());
  const [pendingId, setPendingId] = useState<string | null>(null);

  const switchTrail = useMutation({
    mutationFn: (careerId: string) => trailService.switchTo(careerId),
    onSuccess: async () => {
      void queryClient.invalidateQueries();
      setPendingId(null);
      await navigate({ to: '/' });
    },
    onError: (error) => {
      if (isNotFoundError(error)) {
        setPendingId(null);
        void query.refetch();
        toast.error(t('switch.notFound'));
        return;
      }
      toast.error(t('switch.failed'));
    },
  });

  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  const careers = query.data;
  if (careers.length === 0) return { status: 'empty' };
  const pending = careers.find((career) => career.id === pendingId) ?? null;
  return {
    status: 'success',
    careers,
    pending,
    choose: (careerId) => {
      const target = careers.find((career) => career.id === careerId);
      if (!target || target.active) return;
      setPendingId(careerId);
    },
    cancel: () => {
      if (switchTrail.isPending) return;
      setPendingId(null);
    },
    confirm: () => {
      if (!pending || switchTrail.isPending) return;
      switchTrail.mutate(pending.id);
    },
    switching: switchTrail.isPending,
  };
}
