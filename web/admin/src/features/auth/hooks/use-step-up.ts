import { useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { toApiError } from '@/shared/lib/api-error';
import { createIdempotencyKey } from '@admin/shared/lib/idempotency';
import { codeSchema, type CodeValues } from '../schemas/mfa.schema';
import { submitStepUp } from '../services/mfa.service';

interface Waiter {
  resolve: () => void;
  reject: (error: unknown) => void;
}

export function useStepUp() {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const waiter = useRef<Waiter | null>(null);
  const form = useForm<CodeValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: { code: '' },
  });
  const mutation = useMutation({
    mutationFn: (values: CodeValues) => submitStepUp(values.code),
    onSuccess: (session) => {
      client.setQueryData(['admin-session'], session);
      setOpen(false);
      waiter.current?.resolve();
      waiter.current = null;
    },
    onError: (error) => {
      form.setError('code', { message: toApiError(error).code });
    },
  });
  async function run<T>(action: (idempotencyKey: string) => Promise<T>): Promise<T> {
    const key = createIdempotencyKey();
    try {
      return await action(key);
    } catch (error) {
      if (toApiError(error).code !== 'recent_mfa_required') throw error;
      await new Promise<void>((resolve, reject) => {
        waiter.current = { resolve, reject };
        form.reset();
        setOpen(true);
      });
      return action(key);
    }
  }
  function cancel() {
    setOpen(false);
    waiter.current?.reject(new Error('step_up_cancelled'));
    waiter.current = null;
  }
  return {
    run,
    open,
    cancel,
    form,
    pending: mutation.isPending,
    submit: form.handleSubmit((values) => {
      mutation.mutate(values);
    }),
  };
}
