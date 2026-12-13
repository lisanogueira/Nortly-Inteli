import type { BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  maskPhone,
  nicknameFormSchema,
  type NicknameFormValues,
} from '../schemas/onboarding-forms.schema';
import type { NicknameController } from '../interfaces/onboarding-view.interface';

export interface NicknameStepOptions {
  nickname: string;
  phone: string;
  onChange: (values: Pick<NicknameFormValues, 'nickname' | 'phone'>) => void;
  onDone: (nickname: string, phone: string) => void;
}

export function useNicknameStep({
  nickname,
  phone,
  onChange,
  onDone,
}: NicknameStepOptions): NicknameController {
  const { t } = useTranslation('onboarding');
  const form = useForm<NicknameFormValues>({
    resolver: zodResolver(nicknameFormSchema),
    defaultValues: { nickname, phone },
  });
  return {
    field: form.register('nickname', {
      onChange: (event: BaseSyntheticEvent) => {
        const input: unknown = event.target;
        if (input instanceof HTMLInputElement) onChange({ nickname: input.value, phone });
      },
    }),
    phoneField: form.register('phone', {
      onChange: (event: BaseSyntheticEvent) => {
        const input: unknown = event.target;
        if (input instanceof HTMLInputElement) {
          const value = maskPhone(input.value);
          form.setValue('phone', value, { shouldValidate: true });
          onChange({ nickname: form.getValues('nickname'), phone: value });
        }
      },
    }),
    error: form.formState.errors.nickname?.message,
    phoneError: form.formState.errors.phone?.message,
    rejectTakenPhone: () => {
      form.setError('phone', { message: t('nickname.phoneTaken') });
    },
    submit: (event?: BaseSyntheticEvent) => {
      void form.handleSubmit((values) => {
        onDone(values.nickname, values.phone);
      })(event);
    },
  };
}
