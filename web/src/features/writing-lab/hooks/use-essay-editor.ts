import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toApiError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import { essayRange, liveStats, rangeStatus } from '../domain/text-stats';
import type { Essay } from '../interfaces/writing-lab.interface';
import { writingLabKeys } from '../services/writing-lab.queries';
import { writingLabService } from '../services/writing-lab.service';

export function useEssayEditor(essay: Essay) {
  const { t } = useTranslation('writingLab');
  const toast = useToast();
  const queryClient = useQueryClient();
  const latest = essay.versions.at(-1);
  const [draft, setDraft] = useState(latest?.text ?? '');
  const [selected, setSelected] = useState<number | null>(latest?.number ?? null);
  const store = (next: Essay) => {
    queryClient.setQueryData(writingLabKeys.essay(next.id), next);
    void queryClient.invalidateQueries({ queryKey: writingLabKeys.essays() });
    setSelected(next.versions.at(-1)?.number ?? null);
  };
  const save = useMutation({
    mutationFn: () => writingLabService.saveVersion(essay.id, draft),
    onSuccess: (next) => {
      store(next);
      toast.success(t('editor.saved'));
    },
    onError: () => {
      toast.error(t('errors.save'));
    },
  });
  const review = useMutation({
    mutationFn: (number: number) => writingLabService.review(essay.id, number),
    onSuccess: store,
    onError: (error) => {
      const code = toApiError(error).code;
      toast.error(t(code === 'review_limit_reached' ? 'errors.limit' : 'errors.review'));
    },
  });
  const stats = liveStats(draft);
  const dirty = draft.trim() !== (latest?.text ?? '').trim();
  const viewed = essay.versions.find((version) => version.number === selected) ?? latest;
  return {
    draft,
    setDraft,
    stats,
    range: rangeStatus(stats.words),
    limits: essayRange,
    dirty,
    canSave: dirty && stats.words > 0 && draft.length <= essayRange.maxChars,
    save: () => {
      save.mutate();
    },
    saving: save.isPending,
    viewed,
    select: setSelected,
    canReview: viewed?.review === null,
    review: () => {
      if (viewed) review.mutate(viewed.number);
    },
    reviewing: review.isPending,
  };
}

export type EssayEditor = ReturnType<typeof useEssayEditor>;
