import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { OptionCard } from '@/shared/ui/option-card';
import { ContinueFooter } from './continue-footer';
import { QuestionHeading } from './question-heading';

export interface ChoiceOption<Id extends string> {
  id: Id;
  title: ReactNode;
  description?: string | undefined;
}

export interface ChoiceQuestionProps<Id extends string> {
  kicker?: string | undefined;
  title: string;
  lead?: string | undefined;
  options: ChoiceOption<Id>[];
  selected: Id | null;
  continueLabel?: string | undefined;
  loading?: boolean | undefined;
  onSelect: (id: Id) => void;
  onContinue: () => void;
  onBack?: (() => void) | undefined;
  extra?: ReactNode;
  topExtra?: ReactNode;
}

export function ChoiceQuestion<Id extends string>(props: ChoiceQuestionProps<Id>) {
  const { t } = useTranslation('onboarding');
  return (
    <>
      <QuestionHeading kicker={props.kicker} title={props.title} lead={props.lead} />
      {props.topExtra}
      <div role="radiogroup" aria-label={props.title} className="flex flex-col gap-3">
        {props.options.map((option) => (
          <OptionCard
            key={option.id}
            state={props.selected === option.id ? 'selected' : 'idle'}
            {...(option.description ? { description: option.description } : {})}
            onSelect={() => {
              props.onSelect(option.id);
            }}
          >
            <span className="text-lab font-bold">{option.title}</span>
          </OptionCard>
        ))}
      </div>
      <ContinueFooter
        label={props.continueLabel ?? t('continue')}
        ready={props.selected !== null}
        loading={props.loading}
        hint={props.selected === null ? t('pickHint') : undefined}
        onBack={props.onBack}
        onContinue={props.onContinue}
      >
        {props.extra}
      </ContinueFooter>
    </>
  );
}
