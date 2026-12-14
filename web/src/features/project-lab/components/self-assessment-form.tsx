import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Callout } from '@/shared/ui/callout';
import { Card } from '@/shared/ui/card';
import { ratingScale } from '../domain/phases';
import type { Competency, Indicator } from '../interfaces/project-lab.interface';

export interface SelfAssessmentFormProps {
  indicators: Indicator[];
  ratings: Record<string, number>;
  onRate: (indicatorId: string, value: number) => void;
  reflection: string;
  onReflection: (value: string) => void;
  complete: boolean;
  saving: boolean;
  onSubmit: () => void;
}

const competencyOrder: Competency[] = ['colaboracao', 'comunicacao', 'pensamento-critico'];

export function SelfAssessmentForm(props: SelfAssessmentFormProps) {
  const { t } = useTranslation('projectLab');
  const reflectionId = useId();
  return (
    <Card padding="lg">
      <h2 className="m-0 text-t3 font-extrabold">{t('assessment.title')}</h2>
      <p className="m-0 text-body text-ink-2">{t('assessment.lead')}</p>
      {competencyOrder.map((competency) => (
        <section key={competency} className="flex flex-col gap-3">
          <h3 className="m-0 text-t4 font-extrabold">{t(`competencies.${competency}`)}</h3>
          {props.indicators
            .filter((indicator) => indicator.competency === competency)
            .map((indicator) => (
              <div key={indicator.id} className="flex flex-col gap-2">
                <span className="text-body">{indicator.text}</span>
                <div role="radiogroup" aria-label={indicator.text} className="flex flex-wrap gap-2">
                  {ratingScale.map((value) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={props.ratings[indicator.id] === value}
                      onClick={() => {
                        props.onRate(indicator.id, value);
                      }}
                      className={cn(
                        'cursor-pointer rounded-full border-2 border-solid px-3 py-1 text-sm font-bold',
                        props.ratings[indicator.id] === value
                          ? 'border-teal bg-teal text-white'
                          : 'border-control bg-surface text-ink-2',
                      )}
                    >
                      {t(`assessment.scale.${value}`)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </section>
      ))}
      <label htmlFor={reflectionId} className="text-body font-bold">
        {t('assessment.reflection')}
      </label>
      <textarea
        id={reflectionId}
        value={props.reflection}
        maxLength={1500}
        placeholder={t('assessment.reflectionPlaceholder')}
        onChange={(event) => {
          props.onReflection(event.target.value);
        }}
        className="box-border min-h-[120px] resize-y rounded-16 border-2 border-solid border-control bg-surface px-4 py-3 text-body text-ink outline-none placeholder:text-muted focus:border-focus"
      />
      <Callout icon="info" tone="neutral">
        {t('assessment.disclaimer')}
      </Callout>
      {props.complete ? null : (
        <p className="m-0 text-sm text-ink-2">{t('assessment.incomplete')}</p>
      )}
      <Button
        className="self-start"
        loading={props.saving}
        disabled={!props.complete}
        onClick={props.onSubmit}
      >
        {t('assessment.save')}
      </Button>
    </Card>
  );
}
