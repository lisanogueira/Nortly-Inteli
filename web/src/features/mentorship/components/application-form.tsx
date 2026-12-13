import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import { TextField } from '@/shared/ui/text-field';
import type { ApplicationFormController } from '../hooks/use-application-form';

export interface ApplicationFormProps {
  controller: ApplicationFormController;
  onBack: () => void;
}

export function ApplicationForm({ controller, onBack }: ApplicationFormProps) {
  const { t } = useTranslation('mentorship');
  const { form } = controller;
  const { errors } = form.formState;
  return (
    <Card className="gap-4">
      <Chip tone="violet" className="self-start">
        {t('form.chip')}
      </Chip>
      <p className="text-lead text-ink-2">{t('form.lead')}</p>
      <form noValidate onSubmit={controller.submit} className="flex flex-col gap-4">
        <TextField
          label={t('form.linkedin')}
          placeholder={t('form.linkedinPlaceholder')}
          autoComplete="off"
          error={errors.linkedinUrl?.message}
          {...form.register('linkedinUrl')}
        />
        <TextField
          label={t('form.jobTitle')}
          placeholder={t('form.jobTitlePlaceholder')}
          hint={t('form.jobTitleHint')}
          autoComplete="off"
          error={errors.jobTitle?.message}
          {...form.register('jobTitle')}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="mentor-reason" className="text-lab font-bold">
            {t('form.reason')}
          </label>
          <textarea
            id="mentor-reason"
            rows={3}
            placeholder={t('form.reasonPlaceholder')}
            aria-invalid={errors.reason ? true : undefined}
            className="box-border min-h-24 resize-y rounded-16 border-2 border-solid border-control bg-surface px-4 py-3.5 text-body text-ink outline-none placeholder:text-muted focus:border-focus"
            {...form.register('reason')}
          />
          {errors.reason ? (
            <span role="alert" className="flex items-center gap-1.5 text-sm text-erro-deep">
              <Icon name="info" size={16} />
              {errors.reason.message}
            </span>
          ) : null}
        </div>
        <label className="flex items-start gap-3 text-body">
          <input
            type="checkbox"
            className="mt-0.5 size-6 flex-none accent-teal-deep"
            {...form.register('consent')}
          />
          <span>{t('form.consent')}</span>
        </label>
        {errors.consent ? (
          <span role="alert" className="flex items-center gap-1.5 text-sm text-erro-deep">
            <Icon name="info" size={16} />
            {errors.consent.message}
          </span>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={controller.sending}>
            {t('form.submit')}
          </Button>
          <Button variant="secondary" disabled={controller.sending} onClick={onBack}>
            {t('form.back')}
          </Button>
        </div>
      </form>
    </Card>
  );
}
