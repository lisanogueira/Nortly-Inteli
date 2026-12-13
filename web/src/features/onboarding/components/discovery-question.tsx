import { useTranslation } from 'react-i18next';
import type { DiscoveryQuestion as Question } from '../interfaces/onboarding.interface';
import { ChoiceQuestion } from './choice-question';

export interface DiscoveryQuestionProps {
  question: Question;
  index: number;
  total: number;
  isLast: boolean;
  selected: string | null;
  submitting: boolean;
  onSelect: (optionId: string) => void;
  onContinue: () => void;
  onBack: (() => void) | undefined;
}

export function DiscoveryQuestion(props: DiscoveryQuestionProps) {
  const { t } = useTranslation('onboarding');
  return (
    <ChoiceQuestion
      kicker={t('discovery.counter', { index: props.index + 1, total: props.total })}
      title={props.question.prompt}
      lead={t('discovery.lead')}
      options={props.question.options.map((option) => ({ id: option.id, title: option.label }))}
      selected={props.selected}
      loading={props.submitting}
      continueLabel={props.isLast ? t('discovery.seeResult') : undefined}
      onSelect={props.onSelect}
      onContinue={props.onContinue}
      onBack={props.onBack}
    />
  );
}
