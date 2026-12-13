import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toApiError } from '@/shared/lib/api-error';
import {
  codeSchema,
  recoveryCodeSchema,
  type CodeValues,
  type RecoveryValues,
} from '../schemas/mfa.schema';
import { submitChallenge, submitRecovery } from '../services/mfa.service';

export function useMfaChallenge() {
  const client = useQueryClient();
  const [recovering, setRecovering] = useState(false);
  const [locked, setLocked] = useState(false);
  const codeForm = useForm<CodeValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: '' },
  });
  const recoveryForm = useForm<RecoveryValues>({
    resolver: zodResolver(recoveryCodeSchema),
    defaultValues: { recoveryCode: '' },
  });
  const challenge = useMutation({
    mutationFn: (values: CodeValues) => submitChallenge(values.code),
    onSuccess: (session) => {
      client.setQueryData(['admin-session'], session);
    },
    onError: (error) => {
      if (toApiError(error).status === 401) setLocked(true);
      else codeForm.setError('code', { message: toApiError(error).code });
    },
  });
  const recovery = useMutation({
    mutationFn: (values: RecoveryValues) => submitRecovery(values.recoveryCode),
    onSuccess: (session) => {
      client.setQueryData(['admin-session'], session);
    },
    onError: (error) => {
      recoveryForm.setError('recoveryCode', { message: toApiError(error).code });
    },
  });
  return {
    recovering,
    toggleRecovery: () => {
      setRecovering((current) => !current);
    },
    locked,
    codeForm,
    recoveryForm,
    challengePending: challenge.isPending,
    recoveryPending: recovery.isPending,
    submitCode: codeForm.handleSubmit((values) => {
      challenge.mutate(values);
    }),
    submitRecovery: recoveryForm.handleSubmit((values) => {
      recovery.mutate(values);
    }),
  };
}
