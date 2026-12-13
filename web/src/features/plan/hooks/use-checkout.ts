import type { BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import type { CheckoutFormValues, SubscribeInput } from '../interfaces/plan.interface';
import { cardLast4, checkoutFormSchema } from '../schemas/plan.schema';
import { planService } from '../services/plan.service';
import { usePlanSync } from './use-plan-sync';

export type CheckoutStep = 'form' | 'processing' | 'success' | 'refused';

const emptyForm: CheckoutFormValues = { cardNumber: '', expiry: '', cvc: '' };

export function useCheckout() {
  const { t } = useTranslation('plan');
  const toast = useToast();
  const syncPlan = usePlanSync();
  const [refused, setRefused] = useState(false);
  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: emptyForm,
  });
  const subscribe = useMutation({
    mutationFn: (input: SubscribeInput) => planService.subscribe(input),
    onSuccess: syncPlan,
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'payment_refused') {
        setRefused(true);
        return;
      }
      toast.error(t('checkout.genericError'));
    },
  });

  const step: CheckoutStep = subscribe.isPending
    ? 'processing'
    : subscribe.isSuccess
      ? 'success'
      : refused
        ? 'refused'
        : 'form';

  return {
    step,
    form,
    retryCard: () => {
      setRefused(false);
      subscribe.reset();
      form.reset(emptyForm);
    },
    submit: (event?: BaseSyntheticEvent) => {
      void form.handleSubmit((values) => {
        subscribe.mutate({ method: 'card', cardLast4: cardLast4(values.cardNumber) });
      })(event);
    },
  };
}

export type CheckoutController = ReturnType<typeof useCheckout>;
