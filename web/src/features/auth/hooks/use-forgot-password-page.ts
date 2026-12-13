import { useState, type BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { isRateLimitedError } from '@/shared/lib/api-error';
import { authService } from '../services/auth.service';
import {
  forgotPasswordFormSchema,
  type ForgotPasswordFormValues,
} from '../schemas/auth-forms.schema';

export function useForgotPasswordPage() {
  const { t } = useTranslation('auth');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: '' },
  });
  const request = useMutation({
    mutationFn: (values: ForgotPasswordFormValues) => authService.forgotPassword(values),
    onSuccess: (_result, values) => {
      setSentTo(values.email);
    },
    onError: (error) => {
      form.setError('root', {
        message: isRateLimitedError(error) ? t('errors.rateLimited') : t('errors.generic'),
      });
    },
  });
  return {
    form,
    sent: sentTo !== null,
    sentTo: sentTo ?? '',
    submitting: request.isPending,
    resend: () => {
      if (sentTo) request.mutate({ email: sentTo });
    },
    submit: (event?: BaseSyntheticEvent) => {
      void form.handleSubmit((values) => {
        request.mutate(values);
      })(event);
    },
  };
}
