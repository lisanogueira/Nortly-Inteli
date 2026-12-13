import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useToast } from '@/shared/ui/toast-context';
import { regenerateRecoveryCodes } from '../services/mfa.service';
import { useStepUp } from './use-step-up';

export function useRegenerateRecoveryCodes() {
  const stepUp = useStepUp();
  const toast = useToast();
  const [codes, setCodes] = useState<string[] | null>(null);
  const mutation = useMutation({
    mutationFn: () => stepUp.run(regenerateRecoveryCodes),
    onSuccess: setCodes,
    onError: (error) => {
      if (error instanceof Error && error.message === 'step_up_cancelled') return;
      toast.error(error.message);
    },
  });
  return {
    stepUp,
    codes,
    close: () => {
      setCodes(null);
    },
    pending: mutation.isPending,
    start: () => {
      mutation.mutate();
    },
  };
}
