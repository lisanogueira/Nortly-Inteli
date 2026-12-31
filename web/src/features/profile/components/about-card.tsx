import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { TextField } from '@/shared/ui/text-field';
import type { AboutFormController } from '../hooks/use-about-form';
import type { SituationId, TargetCourseId } from '../interfaces/profile.interface';

const situationIds: SituationId[] = ['studying', 'other-area', 'restarting', 'first-contact'];

const courseIds: TargetCourseId[] = [
  'ciencia-computacao',
  'engenharia-computacao',
  'engenharia-software',
  'sistemas-informacao',
  'adm-tech',
  'undecided',
];

export interface AboutCardProps {
  about: AboutFormController;
  situationId: SituationId | null;
  jobTitle: string;
  targetCourse: TargetCourseId | null;
}

function AboutRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-lab font-bold">{value}</span>
    </div>
  );
}

export function AboutCard({ about, situationId, jobTitle, targetCourse }: AboutCardProps) {
  const { t } = useTranslation('profile');
  const { form, situation } = about;
  return (
    <Card className="gap-3.5">
      <div className="flex items-center justify-between gap-3 md:items-start">
        <div>
          <h2 className="text-t3 font-extrabold">{t('about.title')}</h2>
          <p className="hidden text-sm text-muted md:block">
            {t('about.intro')}{' '}
            <Link to="/perfil/privacidade" className="font-bold text-teal-deep underline">
              {t('about.introLink')}
            </Link>
            .
          </p>
        </div>
        {about.editing ? null : (
          <Button variant="secondary" size="sm" onClick={about.startEditing}>
            {t('about.edit')}
          </Button>
        )}
      </div>
      {about.editing ? (
        <form noValidate onSubmit={about.submit} className="flex flex-col gap-3.5">
          <div
            role="radiogroup"
            aria-label={t('about.situationLabel')}
            className="flex flex-col gap-2"
          >
            {situationIds.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={situation === id}
                onClick={() => {
                  about.pickSituation(id);
                }}
                className={cn(
                  'box-border flex min-h-[60px] cursor-pointer flex-col items-start justify-center rounded-18 border-[3px] border-solid bg-sunken px-[18px] py-2 text-left text-ink',
                  situation === id ? 'border-ink' : 'border-sunken',
                )}
              >
                <span className="text-btn-sm font-bold">{t(`about.situations.${id}.title`)}</span>
                <span className="text-sm text-muted">
                  {t(`about.situations.${id}.description`)}
                </span>
              </button>
            ))}
          </div>
          <div
            role="radiogroup"
            aria-label={t('about.courseLabel')}
            className="flex flex-col gap-2"
          >
            <span className="text-sm font-bold">{t('about.courseLabel')}</span>
            <div className="flex flex-wrap gap-2">
              {courseIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={about.targetCourse === id}
                  onClick={() => {
                    about.pickCourse(id);
                  }}
                  className={cn(
                    'box-border min-h-11 cursor-pointer rounded-full border-[3px] border-solid bg-sunken px-4 text-btn-sm font-bold text-ink',
                    about.targetCourse === id ? 'border-ink' : 'border-sunken',
                  )}
                >
                  {t(`about.courses.${id}`)}
                </button>
              ))}
            </div>
          </div>
          <TextField
            label={t('about.jobTitle')}
            placeholder={t('about.jobTitlePlaceholder')}
            hint={t('about.jobTitleHint')}
            autoComplete="off"
            error={form.formState.errors.jobTitle?.message}
            {...form.register('jobTitle')}
          />
          <div className="flex items-center gap-2.5">
            <Button type="submit" loading={about.saving} className="min-h-12 text-[17px]">
              {t('about.save')}
            </Button>
            <Button variant="ghost" onClick={about.cancelEditing}>
              {t('about.cancel')}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-3">
          <AboutRow
            label={t('about.situationLabel')}
            value={situationId ? t(`about.situations.${situationId}.title`) : t('about.empty')}
          />
          <AboutRow
            label={t('about.courseLabel')}
            value={targetCourse ? t(`about.courses.${targetCourse}`) : t('about.empty')}
          />
          <AboutRow label={t('about.jobTitle')} value={jobTitle || t('about.empty')} />
        </div>
      )}
    </Card>
  );
}
