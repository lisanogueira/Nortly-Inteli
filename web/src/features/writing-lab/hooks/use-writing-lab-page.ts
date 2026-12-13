import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toApiError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import type { EssayPrompt, EssaySummary } from '../interfaces/writing-lab.interface';
import {
  essaysQueryOptions,
  promptsQueryOptions,
  writingLabKeys,
} from '../services/writing-lab.queries';
import { writingLabService } from '../services/writing-lab.service';

export type WritingLabPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | {
      status: 'success';
      prompts: EssayPrompt[];
      essays: EssaySummary[];
      promptTitle: (promptId: string) => string;
      start: (promptId: string) => void;
      startingId: string | null;
      generate: () => void;
      generating: boolean;
    };

export function useWritingLabPage(): WritingLabPageState {
  const { t } = useTranslation('writingLab');
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const prompts = useQuery(promptsQueryOptions());
  const essays = useQuery(essaysQueryOptions());
  const create = useMutation({
    mutationFn: (promptId: string) => writingLabService.create(promptId),
    onSuccess: (essay) => {
      queryClient.setQueryData(writingLabKeys.essay(essay.id), essay);
      void queryClient.invalidateQueries({ queryKey: writingLabKeys.essays() });
      void navigate({ to: '/redacao/$essayId', params: { essayId: essay.id } });
    },
    onError: () => {
      toast.error(t('errors.create'));
    },
  });
  const generate = useMutation({
    mutationFn: () => writingLabService.generatePrompt(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: writingLabKeys.prompts() });
      toast.success(t('generator.done'));
    },
    onError: (error) => {
      const code = toApiError(error).code;
      toast.error(t(code === 'prompt_limit_reached' ? 'generator.limit' : 'generator.error'));
    },
  });
  if (prompts.isPending || essays.isPending) return { status: 'loading' };
  if (prompts.isError || essays.isError) {
    return {
      status: 'error',
      retry: () => {
        void prompts.refetch();
        void essays.refetch();
      },
    };
  }
  const titles = new Map(prompts.data.map((prompt) => [prompt.id, prompt.title]));
  return {
    status: 'success',
    prompts: prompts.data,
    essays: essays.data,
    promptTitle: (promptId) => titles.get(promptId) ?? '',
    start: (promptId) => {
      create.mutate(promptId);
    },
    startingId: create.isPending ? create.variables : null,
    generate: () => {
      generate.mutate();
    },
    generating: generate.isPending,
  };
}
