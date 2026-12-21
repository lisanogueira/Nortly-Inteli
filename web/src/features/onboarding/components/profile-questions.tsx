import { useTranslation } from 'react-i18next';
import {
  familiarityIds,
  startingPointIds,
  type FamiliarityId,
  type StartingPointId,
} from '../interfaces/onboarding.interface';
import { ChoiceQuestion } from './choice-question';

interface ProfileQuestionProps<Id extends string> {
  selected: Id | null;
  onSelect: (id: Id) => void;
  onContinue: () => void;
  onBack: (() => void) | undefined;
}

export function FamiliarityQuestion(props: ProfileQuestionProps<FamiliarityId>) {
  const { t } = useTranslation('onboarding');
  return (
    <ChoiceQuestion
      {...props}
      title={t('familiarity.title')}
      lead={t('familiarity.lead')}
      options={familiarityIds.map((id) => ({
        id,
        title: t(`familiarity.options.${id}.title`),
        description: t(`familiarity.options.${id}.description`),
      }))}
    />
  );
}

export function StartQuestion(props: ProfileQuestionProps<StartingPointId>) {
  const { t } = useTranslation('onboarding');
  return (
    <ChoiceQuestion
      {...props}
      title={t('start.title')}
      lead={t('start.lead')}
      options={startingPointIds.map((id) => ({
        id,
        title: t(`start.options.${id}.title`),
        description: t(`start.options.${id}.description`),
      }))}
    />
  );
}
