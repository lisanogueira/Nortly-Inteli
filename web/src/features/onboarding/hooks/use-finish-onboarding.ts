import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { authKeys, meQueryOptions, type User } from '@/features/auth';
import { resetTours } from '@/features/shell';
import { ApiError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import type {
  CompleteOnboardingInput,
  CompleteOnboardingResult,
  RegisterInput,
  RegisterMethod,
} from '../interfaces/onboarding.interface';
import { onboardingKeys } from '../services/onboarding.queries';
import { onboardingService } from '../services/onboarding.service';
import { clearDraft } from './use-onboarding-draft';

const keptQueryRoots = new Set<unknown>([authKeys.all[0], onboardingKeys.all[0]]);

type FinishRequest =
  { kind: 'register'; input: RegisterInput } | { kind: 'complete'; input: CompleteOnboardingInput };

interface FinishOutcome {
  result: CompleteOnboardingResult;
  user: User | null;
}

async function send(request: FinishRequest): Promise<FinishOutcome> {
  if (request.kind === 'complete') {
    return { result: await onboardingService.complete(request.input), user: null };
  }
  const { user, ...result } = await onboardingService.register(request.input);
  return { result, user };
}

export interface FinishOnboardingHandlers {
  destination: '/' | '/metodologia';
  onEmailTaken: () => void;
  onPhoneTaken: () => void;
}

export function useFinishOnboarding({
  destination,
  onEmailTaken,
  onPhoneTaken,
}: FinishOnboardingHandlers) {
  const { t } = useTranslation('onboarding');
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: send,
    onSuccess: ({ user }) => {
      clearDraft();
      resetTours();
      queryClient.setQueryData(
        meQueryOptions().queryKey,
        (current) => user ?? (current ? { ...current, onboardingCompleted: true } : current),
      );
      void queryClient.invalidateQueries({
        predicate: (query) => !keptQueryRoots.has(query.queryKey[0]),
      });
      void navigate({ to: destination });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'email_taken') {
        onEmailTaken();
        return;
      }
      if (error instanceof ApiError && error.code === 'phone_taken') {
        onPhoneTaken();
        return;
      }
      toast.error(t('account.error'));
    },
  });
  const pendingMethod: RegisterMethod | null =
    mutation.isPending && mutation.variables.kind === 'register'
      ? mutation.variables.input.method
      : null;
  return {
    finishing: mutation.isPending,
    pendingMethod,
    register: (input: RegisterInput) => {
      mutation.mutate({ kind: 'register', input });
    },
    complete: (input: CompleteOnboardingInput) => {
      mutation.mutate({ kind: 'complete', input });
    },
  };
}
