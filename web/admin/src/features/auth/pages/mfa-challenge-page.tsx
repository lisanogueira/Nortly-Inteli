import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { adminEnv } from '@admin/shared/lib/env';
import { TextField } from '@/shared/ui/text-field';
import type { useMfaChallenge } from '../hooks/use-mfa-challenge';

export function MfaChallengePage({ model }: { model: ReturnType<typeof useMfaChallenge> }) {
  const { t } = useTranslation('adminAuth');
  return model.recovering ? (
    <form
      onSubmit={(event) => {
        void model.submitRecovery(event);
      }}
      noValidate
      className="flex flex-col gap-5"
    >
      <Icon name="key" size={40} />
      <h2 className="text-t1 font-extrabold">{t('mfa.useRecovery')}</h2>
      <p className="text-lead text-ink-2">{t('mfa.recoveryHint')}</p>
      <TextField
        label={t('mfa.recoveryCode')}
        autoComplete="off"
        error={
          model.recoveryForm.formState.errors.recoveryCode ? t('mfa.recoveryInvalid') : undefined
        }
        {...model.recoveryForm.register('recoveryCode')}
      />
      {adminEnv.apiMock && <p className="text-sm text-muted">{t('mfa.demoHint')}</p>}
      <Button type="submit" loading={model.recoveryPending}>
        {t('mfa.recoverySubmit')}
      </Button>
      <Button variant="ghost" onClick={model.toggleRecovery}>
        {t('mfa.useApp')}
      </Button>
    </form>
  ) : (
    <form
      onSubmit={(event) => {
        void model.submitCode(event);
      }}
      noValidate
      className="flex flex-col gap-5"
    >
      <Icon name="key" size={40} />
      <h2 className="text-t1 font-extrabold">{t('mfa.challengeTitle')}</h2>
      <p className="text-lead text-ink-2">{t('mfa.challengeLead')}</p>
      <TextField
        label={t('login.code')}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        error={model.codeForm.formState.errors.code ? t('login.invalid') : undefined}
        {...model.codeForm.register('code')}
      />
      {adminEnv.apiMock && <p className="text-sm text-muted">{t('mfa.demoHint')}</p>}
      <Button type="submit" loading={model.challengePending}>
        {t('login.confirm')}
      </Button>
      <Button variant="ghost" onClick={model.toggleRecovery}>
        {t('mfa.useRecovery')}
      </Button>
    </form>
  );
}
