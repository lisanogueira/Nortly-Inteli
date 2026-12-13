import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, type UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import { useShellSummary } from '@/features/shell';
import type { PostTag } from '../interfaces/post.interface';
import { postFormSchema, type PostFormValues } from '../schemas/community-forms.schema';
import { communityKeys } from '../services/community.queries';
import { communityService } from '../services/community.service';

export interface PostComposerView {
  field: UseFormRegisterReturn<'text'>;
  error: string | undefined;
  submitting: boolean;
  submit: () => void;
}

function tagFor(text: string, careerId: string | null): PostTag {
  return text.includes('?') || !careerId ? 'duvida' : careerId;
}

export function usePostComposer(): PostComposerView {
  const { t } = useTranslation('community');
  const toast = useToast();
  const queryClient = useQueryClient();
  const summary = useShellSummary();
  const careerId = summary.status === 'success' ? summary.summary.career.id : null;
  const form = useForm<PostFormValues>({
    resolver: zodResolver(postFormSchema),
    defaultValues: { text: '', tag: 'duvida' },
  });
  const publish = useMutation({
    mutationFn: (values: PostFormValues) =>
      communityService.publish({ text: values.text, tag: tagFor(values.text, careerId) }),
    onSuccess: () => {
      toast.success(t('feed.publishSuccess'));
      form.reset();
      void queryClient.invalidateQueries({ queryKey: communityKeys.posts() });
    },
    onError: () => {
      toast.error(t('feed.publishError'));
    },
  });
  return {
    field: form.register('text'),
    error: form.formState.errors.text?.message,
    submitting: publish.isPending,
    submit: () => {
      void form.handleSubmit((values) => {
        publish.mutate(values);
      })();
    },
  };
}
