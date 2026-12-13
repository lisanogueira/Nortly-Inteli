import type { BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import type { ApplicationInput, MentorshipState } from '../interfaces/mentorship.interface';
import { applicationFormSchema } from '../schemas/mentorship.schema';
import { mentorshipKeys } from '../services/mentorship.queries';
import { mentorshipService } from '../services/mentorship.service';

export function useApplicationForm(mentorship: MentorshipState) {
  const { t } = useTranslation('mentorship');
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useForm<ApplicationInput>({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: {
      linkedinUrl: mentorship.linkedinUrl ?? '',
      jobTitle: mentorship.jobTitle ?? '',
      reason: '',
      consent: false,
    },
  });
  const send = useMutation({
    mutationFn: (input: ApplicationInput) => mentorshipService.apply(input),
    onSuccess: (state) => {
      queryClient.setQueryData(mentorshipKeys.state(), state);
      toast.success(t('form.sent'));
    },
    onError: (error) => {
      const tooSoon = error instanceof ApiError && error.code === 'retry_too_soon';
      toast.error(t(tooSoon ? 'form.retryTooSoon' : 'form.error'));
    },
  });
  return {
    form,
    sending: send.isPending,
    submit: (event?: BaseSyntheticEvent) => {
      void form.handleSubmit((values) => {
        send.mutate(values);
      })(event);
    },
  };
}

export type ApplicationFormController = ReturnType<typeof useApplicationForm>;
