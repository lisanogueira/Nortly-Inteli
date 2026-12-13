import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import { TextField } from '@/shared/ui/text-field';
import { RecoveryCodes } from '../components/recovery-codes';
import type { useMfaEnrollment } from '../hooks/use-mfa-enrollment';

export function MfaEnrollmentPage({ model }: { model: ReturnType<typeof useMfaEnrollment> }) {
  const { t } = useTranslation('adminAuth');
  if (model.recoveryCodes)
    return <RecoveryCodes codes={model.recoveryCodes} onDone={model.finish} />;
  if (model.failed)
    return (
      <div className="flex flex-col gap-5">
        <h2 className="text-t1 font-extrabold">{t('mfa.enrollmentFailed')}</h2>
        <Button onClick={model.retry}>{t('mfa.retry')}</Button>
      </div>
    );
  return (
    <form
      onSubmit={(event) => {
        void model.submit(event);
      }}
      noValidate
      className="flex flex-col gap-5"
    >
      <Icon name="shield" size={40} />
      <h2 className="text-t1 font-extrabold">{t('mfa.enrollTitle')}</h2>
      <p className="text-lead text-ink-2">{t('mfa.enrollLead')}</p>
      {model.qr ? (
        <img
          src={model.qr}
          alt={t('mfa.qrAlt')}
          width={224}
          height={224}
          className="self-center rounded-16 bg-white"
        />
      ) : (
        <div role="status" className="self-center p-8">
          {t('mfa.loading')}
        </div>
      )}
      {model.secret && (
        <p className="text-sm text-muted">
          {t('mfa.manualKey')} <code className="font-mono break-all">{model.secret}</code>
        </p>
      )}
      <TextField
        label={t('login.code')}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        error={model.form.formState.errors.code ? t('login.invalid') : undefined}
        {...model.form.register('code')}
      />
      <Button type="submit" loading={model.pending} disabled={model.loading}>
        {t('login.confirm')}
      </Button>
    </form>
  );
}
