import { useState, type BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ApiError, isRateLimitedError } from '@/shared/lib/api-error';
import { authService } from '../services/auth.service';
import { loginFormSchema, type LoginFormValues } from '../schemas/auth-forms.schema';
import type { AuthStep } from '../interfaces/auth-step.interface';
import { useAuthSuccess } from './use-auth-success';
import { useOAuth } from './use-oauth';

export function useLoginPage() {
  const { t } = useTranslation('auth');
  const [step, setStep] = useState<AuthStep>('options');
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });
  const onSuccess = useAuthSuccess();
  const oauth = useOAuth();
  const login = useMutation({
    mutationFn: (values: LoginFormValues) => authService.login(values),
    onSuccess,
    onError: (error) => {
      const message = isRateLimitedError(error)
        ? t('errors.rateLimited')
        : error instanceof ApiError && error.status === 401
          ? t('errors.invalidCredentials')
          : t('errors.generic');
      form.setError('root', { message });
    },
  });
  return {
    step,
    showEmail: () => {
      setStep('email');
    },
    showOptions: () => {
      form.clearErrors();
      setStep('options');
    },
    form,
    oauth,
    submitting: login.isPending,
    submit: (event?: BaseSyntheticEvent) => {
      void form.handleSubmit((values) => {
        login.mutate(values);
      })(event);
    },
  };
}
