import type { BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useCareers } from '@/features/onboarding';
import { useToast } from '@/shared/ui/toast-context';
import type { MentorTrail, TrailFormValues } from '../interfaces/mentorship.interface';
import { trailFormSchema } from '../schemas/mentorship.schema';
import { mentorshipKeys } from '../services/mentorship.queries';
import { mentorshipService } from '../services/mentorship.service';

function defaultsFrom(trail: MentorTrail | null): TrailFormValues {
  if (!trail) return { name: '', career: '', steps: [{ title: '' }] };
  return {
    name: trail.name,
    career: trail.career,
    steps: trail.steps.map((title) => ({ title })),
  };
}

export function useTrailForm(draft: MentorTrail | null, onSent: () => void) {
  const { t } = useTranslation('mentorship');
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useForm<TrailFormValues>({
    resolver: zodResolver(trailFormSchema),
    defaultValues: defaultsFrom(draft),
  });
  const { careers } = useCareers();
  const firstCareerId = careers[0]?.id;
  useEffect(() => {
    if (firstCareerId && !form.getValues('career')) form.setValue('career', firstCareerId);
  }, [firstCareerId, form]);
  const steps = useFieldArray({ control: form.control, name: 'steps' });
  const career = useWatch({ control: form.control, name: 'career' });
  const send = useMutation({
    mutationFn: (values: TrailFormValues) =>
      mentorshipService.submitTrail({
        name: values.name.trim(),
        career: values.career,
        steps: values.steps.map((step) => step.title.trim()).filter((title) => title.length > 0),
      }),
    onSuccess: (state) => {
      queryClient.setQueryData(mentorshipKeys.trail(), state);
      toast.success(t('trail.form.sent'));
      onSent();
    },
    onError: () => {
      toast.error(t('trail.form.error'));
    },
  });
  return {
    form,
    steps: steps.fields,
    career,
    careers,
    sending: send.isPending,
    addStep: () => {
      steps.append({ title: '' }, { shouldFocus: true });
    },
    pickCareer: (next: TrailFormValues['career']) => {
      form.setValue('career', next, { shouldDirty: true });
    },
    submit: (event?: BaseSyntheticEvent) => {
      void form.handleSubmit((values) => {
        send.mutate(values);
      })(event);
    },
  };
}

export type TrailFormController = ReturnType<typeof useTrailForm>;
