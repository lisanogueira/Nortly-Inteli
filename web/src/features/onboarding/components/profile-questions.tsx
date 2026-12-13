import { useTranslation } from 'react-i18next';
import {
  goalIds,
  levelIds,
  startingPointIds,
  type GoalId,
  type LevelId,
  type StartingPointId,
} from '../interfaces/onboarding.interface';
import { ChoiceQuestion } from './choice-question';

interface ProfileQuestionProps<Id extends string> {
  selected: Id | null;
  onSelect: (id: Id) => void;
  onContinue: () => void;
  onBack: (() => void) | undefined;
}

export function LevelQuestion(props: ProfileQuestionProps<LevelId>) {
  const { t } = useTranslation('onboarding');
  return (
    <ChoiceQuestion
      {...props}
      title={t('level.title')}
      lead={t('level.lead')}
      options={levelIds.map((id) => ({
        id,
        title: t(`level.options.${id}.title`),
        description: t(`level.options.${id}.description`),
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

export function GoalQuestion(props: ProfileQuestionProps<GoalId>) {
  const { t } = useTranslation('onboarding');
  return (
    <ChoiceQuestion
      {...props}
      title={t('goal.title')}
      lead={t('goal.lead')}
      options={goalIds.map((id) => ({
        id,
        title: t(`goal.options.${id}.title`),
        description: t(`goal.options.${id}.description`),
      }))}
    />
  );
}
