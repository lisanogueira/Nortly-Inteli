import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Segmented } from '@/shared/ui/segmented';
import { TextField } from '@/shared/ui/text-field';
import type { TrailFormController } from '../hooks/use-trail-form';

export interface TrailFormCardProps {
  controller: TrailFormController;
}

export function TrailFormCard({ controller }: TrailFormCardProps) {
  const { t } = useTranslation('mentorship');
  const { form } = controller;
  const careerOptions = controller.careers.map((career) => ({
    value: career.id,
    label: career.name,
  }));
  const { errors } = form.formState;
  return (
    <Card className="gap-4">
      <h2 className="text-t2 font-extrabold">{t('trail.form.title')}</h2>
      <form noValidate onSubmit={controller.submit} className="flex flex-col gap-4">
        <TextField
          label={t('trail.form.name')}
          placeholder={t('trail.form.namePlaceholder')}
          autoComplete="off"
          error={errors.name?.message}
          {...form.register('name')}
        />
        <div className="flex flex-col gap-1.5">
          <span className="text-lab font-bold">{t('trail.form.career')}</span>
          <Segmented
            label={t('trail.form.career')}
            value={controller.career}
            options={careerOptions}
            onChange={controller.pickCareer}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-lab font-bold">{t('trail.form.steps')}</span>
          <div className="flex flex-col gap-2">
            {controller.steps.map((step, index) => (
              <div
                key={step.id}
                className="flex min-h-14 items-center gap-3.5 rounded-16 bg-sunken px-4"
              >
                <span className="font-mono text-mono">{String(index + 1).padStart(2, '0')}</span>
                <input
                  aria-label={t('trail.form.stepLabel', { index: index + 1 })}
                  placeholder={t('trail.form.stepPlaceholder')}
                  autoComplete="off"
                  className="min-w-0 flex-1 border-0 bg-transparent p-0 text-lab font-bold text-ink outline-none placeholder:font-normal placeholder:text-muted"
                  {...form.register(`steps.${index}.title`)}
                />
              </div>
            ))}
          </div>
          {errors.steps?.root?.message ? (
            <span role="alert" className="text-sm text-erro-deep">
              {errors.steps.root.message}
            </span>
          ) : null}
          <Button variant="ghost" size="sm" className="self-start" onClick={controller.addStep}>
            {t('trail.form.addStep')}
          </Button>
        </div>
        <Button type="submit" loading={controller.sending} className="self-start">
          {t('trail.form.submit')}
        </Button>
      </form>
    </Card>
  );
}
