import type { BaseSyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { OAuthButtons } from '@/features/auth';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { TextField } from '@/shared/ui/text-field';
import type { AccountController } from '../interfaces/onboarding-view.interface';
import { ContinueFooter } from './continue-footer';
import { QuestionHeading } from './question-heading';

export interface AccountStepProps {
  account: AccountController;
  onBack: (() => void) | undefined;
}

function EmailFields({ account }: { account: AccountController }) {
  const { t } = useTranslation('onboarding');
  return (
    <div className="flex flex-col gap-4">
      <TextField
        label={t('account.email')}
        type="email"
        autoComplete="email"
        placeholder={t('account.emailPlaceholder')}
        error={account.emailError}
        {...account.emailField}
      />
      <TextField
        label={t('account.password')}
        hint={t('account.passwordHint')}
        type="password"
        autoComplete="new-password"
        placeholder={t('account.passwordPlaceholder')}
        error={account.passwordError}
        {...account.passwordField}
      />
    </div>
  );
}

export function AccountStep({ account, onBack }: AccountStepProps) {
  const { t } = useTranslation('onboarding');
  const onSubmit = (event: BaseSyntheticEvent) => {
    event.preventDefault();
    account.submit(event);
  };
  if (account.legacy) {
    return (
      <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col gap-5">
        <QuestionHeading title={t('account.legacyTitle')} lead={t('account.legacyLead')} />
        <ContinueFooter
          label={t('account.legacySubmit')}
          ready
          onBack={onBack}
          onContinue={account.submit}
        />
      </form>
    );
  }
  if (account.stage === 'method') {
    const pending = account.pendingMethod === 'email' ? null : account.pendingMethod;
    return (
      <div className="flex flex-1 flex-col gap-5">
        <QuestionHeading title={t('account.methodTitle')} lead={t('account.methodLead')} />
        <div className="flex flex-col gap-3">
          <OAuthButtons
            labels={{
              google: t('account.google'),
              github: t('account.github'),
              email: t('account.emailOption'),
            }}
            pendingProvider={pending}
            onContinue={account.continueWith}
            onEmail={account.chooseEmail}
          />
        </div>
        <span className="text-sm text-muted">{t('account.terms')}</span>
        <div className="mt-auto flex pb-2">
          <Button variant="ghost" onClick={account.backStage}>
            <Icon name="back" size={18} />
            {t('back')}
          </Button>
        </div>
      </div>
    );
  }
  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-1 flex-col gap-5">
      <QuestionHeading title={t('account.emailTitle')} />
      <EmailFields account={account} />
      <span className="text-sm text-muted">{t('account.terms')}</span>
      <ContinueFooter
        label={t('account.submit')}
        loading={account.pendingMethod === 'email'}
        onBack={account.backStage}
        onContinue={account.submit}
      />
    </form>
  );
}
