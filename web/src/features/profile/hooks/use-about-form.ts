import { useState, type BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { AboutFormValues, ProfileOverview } from '../interfaces/profile.interface';
import { aboutFormSchema } from '../schemas/profile.schema';
import { profileKeys } from '../services/profile.queries';
import { profileService } from '../services/profile.service';

function valuesOf(profile: ProfileOverview): AboutFormValues {
  return {
    situation: profile.situation,
    jobTitle: profile.jobTitle,
    targetCourse: profile.targetCourse,
  };
}

export function useAboutForm(profile: ProfileOverview) {
  const { t } = useTranslation('profile');
  const toast = useToast();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const form = useForm<AboutFormValues>({
    resolver: zodResolver(aboutFormSchema),
    defaultValues: valuesOf(profile),
  });
  const situation = useWatch({ control: form.control, name: 'situation' });
  const targetCourse = useWatch({ control: form.control, name: 'targetCourse' });
  const save = useMutation({
    mutationFn: (values: AboutFormValues) => {
      if (values.situation === null) throw new Error('situation');
      return profileService.updateAbout({
        situation: values.situation,
        jobTitle: values.jobTitle,
        targetCourse: values.targetCourse,
      });
    },
    onSuccess: (next) => {
      queryClient.setQueryData(profileKeys.overview(), next);
      form.reset(valuesOf(next));
      setEditing(false);
      toast.success(t('about.saved'));
    },
    onError: () => {
      toast.error(t('about.saveError'));
    },
  });
  return {
    form,
    situation,
    targetCourse,
    editing,
    startEditing: () => {
      setEditing(true);
    },
    cancelEditing: () => {
      form.reset(valuesOf(profile));
      setEditing(false);
    },
    saving: save.isPending,
    pickSituation: (next: AboutFormValues['situation']) => {
      form.setValue('situation', next, { shouldDirty: true, shouldValidate: true });
    },
    pickCourse: (next: AboutFormValues['targetCourse']) => {
      form.setValue('targetCourse', next, { shouldDirty: true });
    },
    submit: (event?: BaseSyntheticEvent) => {
      void form.handleSubmit((values) => {
        save.mutate(values);
      })(event);
    },
  };
}

export type AboutFormController = ReturnType<typeof useAboutForm>;
