import type { BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { MentorBioFormValues, MentorshipState } from '../interfaces/mentorship.interface';
import { mentorBioFormSchema } from '../schemas/mentorship.schema';
import { mentorshipKeys } from '../services/mentorship.queries';
import { mentorshipService } from '../services/mentorship.service';

export function useMentorBioForm(mentorship: MentorshipState) {
  const { t } = useTranslation('mentorship');
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useForm<MentorBioFormValues>({
    resolver: zodResolver(mentorBioFormSchema),
    defaultValues: { bio: mentorship.bio ?? '' },
  });
  const bio = useWatch({ control: form.control, name: 'bio' });
  const save = useMutation({
    mutationFn: (values: MentorBioFormValues) => mentorshipService.updateBio(values.bio),
    onSuccess: (state) => {
      queryClient.setQueryData(mentorshipKeys.state(), state);
      toast.success(t('bio.saved'));
    },
    onError: () => {
      toast.error(t('bio.error'));
    },
  });
  return {
    form,
    saving: save.isPending,
    length: bio.length,
    submit: (event?: BaseSyntheticEvent) => {
      void form.handleSubmit((values) => {
        save.mutate(values);
      })(event);
    },
  };
}

export type MentorBioFormController = ReturnType<typeof useMentorBioForm>;
