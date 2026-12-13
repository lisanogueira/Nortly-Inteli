import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import type { MentorBioFormController } from '../hooks/use-mentor-bio-form';

export interface MentorBioCardProps {
  controller: MentorBioFormController;
}

export function MentorBioCard({ controller }: MentorBioCardProps) {
  const { t } = useTranslation('mentorship');
  const { form } = controller;
  const { errors } = form.formState;
  return (
    <Card className="mt-6 gap-4">
      <h2 className="text-t2 font-extrabold">{t('bio.title')}</h2>
      <p className="text-lead text-ink-2">{t('bio.lead')}</p>
      <form noValidate onSubmit={controller.submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="mentor-bio" className="text-lab font-bold">
            {t('bio.title')}
          </label>
          <textarea
            id="mentor-bio"
            rows={5}
            placeholder={t('bio.placeholder')}
            aria-invalid={errors.bio ? true : undefined}
            className="box-border min-h-32 resize-y rounded-16 border-2 border-solid border-control bg-surface px-4 py-3.5 text-body text-ink outline-none placeholder:text-muted focus:border-focus"
            {...form.register('bio')}
          />
          <span className="self-end font-mono text-mono text-muted">
            {t('bio.counter', { count: controller.length })}
          </span>
          {errors.bio ? (
            <span role="alert" className="flex items-center gap-1.5 text-sm text-erro-deep">
              <Icon name="info" size={16} />
              {errors.bio.message}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={controller.saving}>
            {t('bio.save')}
          </Button>
        </div>
      </form>
    </Card>
  );
}
