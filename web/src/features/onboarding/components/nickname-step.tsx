import type { BaseSyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { TextField } from '@/shared/ui/text-field';
import type { NicknameController } from '../interfaces/onboarding-view.interface';
import { ContinueFooter } from './continue-footer';
import { QuestionHeading } from './question-heading';

const nicknameAutocomplete = 'nickname';

export interface NicknameStepProps extends NicknameController {
  onBack: (() => void) | undefined;
}

export function NicknameStep({
  field,
  phoneField,
  error,
  phoneError,
  submit,
  onBack,
}: NicknameStepProps) {
  const { t } = useTranslation('onboarding');
  const onSubmit = (event: BaseSyntheticEvent) => {
    submit(event);
  };
  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col gap-5">
      <QuestionHeading title={t('nickname.title')} lead={t('nickname.lead')} />
      <TextField
        label={t('nickname.label')}
        hint={t('nickname.hint')}
        placeholder={t('nickname.placeholder')}
        autoComplete={nicknameAutocomplete}
        maxLength={24}
        error={error}
        {...field}
      />
      <TextField
        label={t('nickname.phoneLabel')}
        hint={t('nickname.phoneHint')}
        placeholder={t('nickname.phonePlaceholder')}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        error={phoneError}
        {...phoneField}
      />
      <ContinueFooter label={t('continue')} onBack={onBack} onContinue={submit} />
    </form>
  );
}
