import { useState, type BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { OnboardingAnswers, RegisterMethod } from '../interfaces/onboarding.interface';
import type { AccountController, AccountStage } from '../interfaces/onboarding-view.interface';
import {
  emailAccountFormSchema,
  type EmailAccountFormValues,
} from '../schemas/onboarding-forms.schema';
import { useFinishOnboarding } from './use-finish-onboarding';
import { authService } from '@/features/auth/services/auth.service';

export interface AccountStepOptions {
  legacy: boolean;
  phone: string;
  answersFor: () => OnboardingAnswers | null;
  onChoosePlan: () => void;
  onEmailTaken: () => void;
  onPhoneTaken: () => void;
}

export const oauthPhoneStorageKey = 'nortly-oauth-onboarding-phone';

function saveOAuthPhone(phone: string): void {
  try {
    window.sessionStorage.setItem(oauthPhoneStorageKey, phone);
  } catch {
    return;
  }
}

interface PendingRegistration {
  method: RegisterMethod;
  email?: string;
  password?: string;
}

export function useAccountStep({
  legacy,
  phone,
  answersFor,
  onChoosePlan,
  onEmailTaken,
  onPhoneTaken,
}: AccountStepOptions): AccountController {
  const { t } = useTranslation('onboarding');
  const [stage, setStage] = useState<AccountStage>('method');
  const [registration, setRegistration] = useState<PendingRegistration | null>(null);
  const form = useForm<EmailAccountFormValues>({
    resolver: zodResolver(emailAccountFormSchema),
    defaultValues: { email: '', password: '' },
  });
  const finish = useFinishOnboarding({
    onEmailTaken: () => {
      form.setError('email', { message: t('account.emailTaken') });
      onEmailTaken();
    },
    onPhoneTaken,
  });

  return {
    legacy,
    stage,
    chooseEmail: () => {
      setStage('email');
    },
    backStage: () => {
      setStage('method');
    },
    phone,
    emailField: form.register('email'),
    passwordField: form.register('password'),
    emailError: form.formState.errors.email?.message,
    passwordError: form.formState.errors.password?.message,
    pendingMethod: finish.pendingMethod,
    finishing: finish.finishing,
    continueWith: (method) => {
      setRegistration({ method });
      onChoosePlan();
    },
    continueAfterPlan: () => {
      const answers = answersFor();
      if (!answers) return;
      if (legacy) {
        finish.complete(answers);
        return;
      }
      if (!registration) return;
      if (registration.method !== 'email') {
        saveOAuthPhone(phone);
        authService.beginOAuth(registration.method);
        return;
      }
      finish.register({ ...answers, ...registration });
    },
    submit: (event?: BaseSyntheticEvent) => {
      if (legacy) {
        onChoosePlan();
        return;
      }
      void form.handleSubmit((values) => {
        setRegistration({ method: 'email', email: values.email, password: values.password });
        onChoosePlan();
      })(event);
    },
  };
}
