import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, type UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import { replyFormSchema, type ReplyFormValues } from '../schemas/community-forms.schema';
import { communityKeys } from '../services/community.queries';
import { communityService } from '../services/community.service';

export interface ReplyComposerView {
  field: UseFormRegisterReturn<'text'>;
  error: string | undefined;
  submitting: boolean;
  submit: () => void;
}

export function useReplyComposer(postId: string): ReplyComposerView {
  const { t } = useTranslation('community');
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useForm<ReplyFormValues>({
    resolver: zodResolver(replyFormSchema),
    defaultValues: { text: '' },
  });
  const reply = useMutation({
    mutationFn: (values: ReplyFormValues) => communityService.reply(postId, values.text),
    onSuccess: () => {
      toast.success(t('reply.success'));
      form.reset();
      void queryClient.invalidateQueries({ queryKey: communityKeys.posts() });
    },
    onError: () => {
      toast.error(t('reply.error'));
    },
  });
  return {
    field: form.register('text'),
    error: form.formState.errors.text?.message,
    submitting: reply.isPending,
    submit: () => {
      void form.handleSubmit((values) => {
        reply.mutate(values);
      })();
    },
  };
}
