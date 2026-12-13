import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { OnboardingCareer } from '../interfaces/onboarding.interface';
import { ContinueFooter } from './continue-footer';
import { QuestionHeading } from './question-heading';

export interface CareerDetailsProps {
  career: OnboardingCareer;
  onChoose: () => void;
  onBack: () => void;
}

export function CareerDetails({ career, onChoose, onBack }: CareerDetailsProps) {
  const { t } = useTranslation('onboarding');
  const hiddenStages = Math.max(0, career.totalStages - career.stages.length);
  return (
    <>
      <QuestionHeading kicker={t('details.kicker')} title={t('details.title')} />
      <Card className="gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-t2 font-extrabold">{career.name}</h2>
          <Chip tone="teal">{t('details.reviewed')}</Chip>
        </div>
        <p className="text-lead text-ink-2">{career.summary}</p>
        <div className="flex flex-col gap-1.5">
          <span className="text-kick font-semibold text-muted">{t('details.dayToDay')}</span>
          <ul className="m-0 list-disc pl-5 text-body">
            {career.dayToDay.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-kick font-semibold text-muted">
            {t('details.trail', { count: career.totalStages })}
          </span>
          <ol className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 p-0">
            {career.stages.map((stage) => (
              <li key={stage.index} className="flex flex-col gap-0.5 rounded-20 bg-sunken p-4">
                <span className="text-lab font-bold">{stage.title}</span>
                <span className="text-sm text-muted">
                  {stage.tasks.length > 0
                    ? t('details.stageTasks', { count: stage.tasks.length })
                    : t('details.stageReview')}
                </span>
              </li>
            ))}
          </ol>
          {hiddenStages > 0 ? (
            <span className="text-sm text-muted">
              {t('details.moreStages', { count: hiddenStages })}
            </span>
          ) : null}
        </div>
      </Card>
      <ContinueFooter
        label={t('details.choose')}
        backLabel={t('details.backToList')}
        onBack={onBack}
        onContinue={onChoose}
      />
    </>
  );
}
