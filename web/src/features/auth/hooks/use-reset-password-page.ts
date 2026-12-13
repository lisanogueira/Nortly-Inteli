import { useEffect, useState, type BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { useMutation } from '@tanstack/react-query';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ApiError, isRateLimitedError } from '@/shared/lib/api-error';
import { authService } from '../services/auth.service';
import {
  resetPasswordFormSchema,
  type ResetPasswordFormValues,
} from '../schemas/auth-forms.schema';

export type ResetPasswordPageState =
  | { status: 'invalid' }
  | {
      status: 'form';
      form: UseFormReturn<ResetPasswordFormValues>;
      submitting: boolean;
      submit: (event?: BaseSyntheticEvent) => void;
    };

export function useResetPasswordPage(tokenFromUrl: string | undefined): ResetPasswordPageState {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const [token] = useState(tokenFromUrl);
  useEffect(() => {
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);
  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { password: '', confirm: '' },
  });
  const reset = useMutation({
    mutationFn: (values: ResetPasswordFormValues) =>
      authService.resetPassword({ token: token ?? '', password: values.password }),
    onSuccess: () => navigate({ to: '/entrar', search: { senhaRedefinida: true } }),
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'reset_token_invalid') return;
      form.setError('root', {
        message: isRateLimitedError(error) ? t('errors.rateLimited') : t('errors.generic'),
      });
    },
  });
  const rejected = reset.error instanceof ApiError && reset.error.code === 'reset_token_invalid';
  if (!token || rejected) return { status: 'invalid' };
  return {
    status: 'form',
    form,
    submitting: reset.isPending,
    submit: (event) => {
      void form.handleSubmit((values) => {
        reset.mutate(values);
      })(event);
    },
  };
}
