import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import type { OnboardingCareer } from '../interfaces/onboarding.interface';
import { ChoiceQuestion } from './choice-question';

export interface CareerListProps {
  careers: OnboardingCareer[];
  selected: string | null;
  onSelect: (careerId: string) => void;
  onContinue: () => void;
  onDiscover: () => void;
  onBack: (() => void) | undefined;
}

export function CareerList({
  careers,
  selected,
  onSelect,
  onContinue,
  onDiscover,
  onBack,
}: CareerListProps) {
  const { t } = useTranslation('onboarding');
  const ordered = [...careers].sort((a, b) => Number(b.published) - Number(a.published));
  return (
    <ChoiceQuestion
      title={t('careers.title')}
      lead={t('careers.lead')}
      options={ordered.map((career) => ({
        id: career.id,
        description: career.summary,
        title: (
          <span className="flex flex-wrap items-center gap-2">
            {career.name}
            {career.published ? null : <Chip>{t('careers.preparing')}</Chip>}
          </span>
        ),
      }))}
      selected={selected}
      continueLabel={t('careers.details')}
      onSelect={onSelect}
      onContinue={onContinue}
      onBack={onBack}
      topExtra={
        <Button variant="secondary" block onClick={onDiscover}>
          {t('careers.discover')}
        </Button>
      }
    />
  );
}
