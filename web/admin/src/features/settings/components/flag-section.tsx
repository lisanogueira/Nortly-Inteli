import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { TextField } from '@/shared/ui/text-field';
import { Toggle } from '@/shared/ui/toggle';
import { formatDateTime } from '@/shared/lib/format';
import { useFlagChange } from '../hooks/use-flag-change';
import type { FeatureFlag } from '../interfaces/settings.interface';
import { FailureAlert } from './failure-alert';

export function FlagSection({ flags }: { flags: FeatureFlag[] }) {
  const { t } = useTranslation('adminSettings');
  const model = useFlagChange();
  const { errors } = model.form.formState;
  return (
    <section className="flex flex-col gap-4 rounded-28 bg-surface p-7">
      <h2 className="text-t3 font-bold">{t('flags')}</h2>
      <p className="text-sm text-muted">{t('flagsLead')}</p>
      {flags.map((flag) => (
        <div className="flex items-center justify-between gap-4 py-3" key={flag.key}>
          <div className="min-w-0">
            <strong>{flag.label}</strong>
            <p className="text-sm text-muted">{flag.detail}</p>
            <p className="text-sm text-muted">
              {t('flagUpdated', { date: formatDateTime(flag.updatedAt) })}
            </p>
          </div>
          <Toggle
            checked={flag.enabled}
            label={flag.label}
            disabled={model.pending}
            onChange={(enabled) => {
              model.open({ flag, enabled });
            }}
          />
        </div>
      ))}
      <Dialog
        open={model.change !== null}
        title={t('flagDialogTitle')}
        description={model.change ? t(model.change.enabled ? 'flagOn' : 'flagOff') : undefined}
        onClose={model.close}
      >
        {model.change ? <p className="font-bold">{model.change.flag.label}</p> : null}
        <FailureAlert failureKey={model.failureKey} />
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            void model.submit(event);
          }}
        >
          <TextField
            label={t('reason')}
            hint={t('reasonHint')}
            {...model.form.register('reason')}
            error={errors.reason ? t('reasonError') : undefined}
          />
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" disabled={model.pending} onClick={model.close}>
              {t('cancel')}
            </Button>
            <Button type="submit" loading={model.pending}>
              {t('confirm')}
            </Button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}
