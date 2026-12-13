import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { MentorshipState } from '../interfaces/mentorship.interface';
import { mentorshipKeys, mentorshipStateQueryOptions } from '../services/mentorship.queries';
import { mentorshipService } from '../services/mentorship.service';

export type MentorshipStep = 'intro' | 'form';
export type MentorshipTitleKey =
  'intro.title' | 'form.title' | 'pending.title' | 'verified.title' | 'refused.title';

function titleKeyFor(status: MentorshipState['status'], step: MentorshipStep): MentorshipTitleKey {
  if (status === 'verified') return 'verified.title';
  if (status === 'pending') return 'pending.title';
  if (step === 'form') return 'form.title';
  if (status === 'refused') return 'refused.title';
  return 'intro.title';
}

export type MentorshipPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | {
      status: 'success';
      mentorship: MentorshipState;
      step: MentorshipStep;
      titleKey: MentorshipTitleKey;
      connecting: boolean;
      connect: () => void;
      backToIntro: () => void;
      openForm: () => void;
    };

export function useMentorshipPage(): MentorshipPageState {
  const { t } = useTranslation('mentorship');
  const toast = useToast();
  const queryClient = useQueryClient();
  const query = useQuery(mentorshipStateQueryOptions());
  const [step, setStep] = useState<MentorshipStep>('intro');
  const connect = useMutation({
    mutationFn: () => mentorshipService.connectLinkedin(),
    onSuccess: (state) => {
      queryClient.setQueryData(mentorshipKeys.state(), state);
      setStep('form');
    },
    onError: () => {
      toast.error(t('intro.connectError'));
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
  return {
    status: 'success',
    mentorship: query.data,
    step,
    titleKey: titleKeyFor(query.data.status, step),
    connecting: connect.isPending,
    connect: () => {
      connect.mutate();
    },
    backToIntro: () => {
      setStep('intro');
    },
    openForm: () => {
      setStep('form');
    },
  };
}
