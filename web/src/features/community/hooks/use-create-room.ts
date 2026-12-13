import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import { useCareers } from '@/features/onboarding';
import { roomFormSchema, type RoomFormValues } from '../schemas/community-forms.schema';
import { communityKeys } from '../services/community.queries';
import { roomsService } from '../services/rooms.service';

export type CreateRoomStep = 'form' | 'confirm';

export interface CreateRoomView {
  isOpen: boolean;
  step: CreateRoomStep;
  form: UseFormReturn<RoomFormValues>;
  values: RoomFormValues;
  submitting: boolean;
  open: () => void;
  close: () => void;
  next: () => void;
  edit: () => void;
  submit: () => void;
}

const defaults: RoomFormValues = {
  name: '',
  careerId: '',
  day: 'tomorrow',
  time: '19:30',
  focusMinutes: 25,
};

export function useCreateRoom(): CreateRoomView {
  const { t } = useTranslation('community');
  const toast = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<CreateRoomStep>('form');
  const form = useForm<RoomFormValues>({
    resolver: zodResolver(roomFormSchema),
    defaultValues: defaults,
  });
  const { careers } = useCareers();
  const firstCareerId = careers[0]?.id;
  useEffect(() => {
    if (firstCareerId && !form.getValues('careerId')) form.setValue('careerId', firstCareerId);
  }, [firstCareerId, form]);
  const values = useWatch({ control: form.control, defaultValue: defaults });
  const create = useMutation({
    mutationFn: (values: RoomFormValues) => roomsService.create(values),
    onSuccess: () => {
      toast.success(t('createRoom.success'));
      form.reset(defaults);
      setStep('form');
      setIsOpen(false);
      void queryClient.invalidateQueries({ queryKey: communityKeys.rooms() });
    },
    onError: () => {
      toast.error(t('createRoom.error'));
    },
  });
  return {
    isOpen,
    step,
    form,
    values: { ...defaults, ...values },
    submitting: create.isPending,
    open: () => {
      setStep('form');
      setIsOpen(true);
    },
    close: () => {
      setIsOpen(false);
    },
    next: () => {
      void form.handleSubmit(() => {
        setStep('confirm');
      })();
    },
    edit: () => {
      setStep('form');
    },
    submit: () => {
      create.mutate(roomFormSchema.parse(form.getValues()));
    },
  };
}
