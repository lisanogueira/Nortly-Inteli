import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/lib/format';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Callout } from '@/shared/ui/callout';
import { Card } from '@/shared/ui/card';
import { ProgressBar } from '@/shared/ui/progress-bar';
import type { Indicator, Session } from '../interfaces/project-lab.interface';

export interface AssessmentResultProps {
  session: Session;
  indicators: Indicator[];
}

const tones = { colaboracao: 'teal', comunicacao: 'azul', 'pensamento-critico': 'violet' } as const;

export function AssessmentResult({ session, indicators }: AssessmentResultProps) {
  const { t } = useTranslation('projectLab');
  const focus = indicators.filter((indicator) => session.assessment.focus.includes(indicator.id));
  return (
    <Card padding="lg">
      <span className="text-lab font-bold text-ink-2">{t('result.title')}</span>
      <span className="text-t1 font-extrabold">
        {t('result.total', { total: formatNumber(session.assessment.total) })}
      </span>
      <div className="flex flex-col gap-3">
        {session.assessment.competencies.map((score) => {
          const label = `${t(`competencies.${score.competency}`)}: ${t('result.points', {
            points: formatNumber(score.points),
            max: score.max,
          })}`;
          return (
            <div key={score.competency} className="flex flex-col gap-1">
              <span className="text-sm font-bold">{label}</span>
              <ProgressBar
                value={(score.points / score.max) * 100}
                label={label}
                tone={tones[score.competency]}
              />
            </div>
          );
        })}
      </div>
      <h3 className="m-0 text-t4 font-extrabold">{t('result.focus')}</h3>
      <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-body">
        {focus.map((indicator) => (
          <li key={indicator.id}>{indicator.text}</li>
        ))}
      </ul>
      <Callout icon="info" tone="neutral">
        {t('assessment.disclaimer')}
      </Callout>
      <Link
        to="/projeto"
        className={buttonVariants({ variant: 'secondary', className: 'self-start' })}
      >
        {t('result.again')}
      </Link>
    </Card>
  );
}
