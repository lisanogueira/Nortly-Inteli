import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import type { SuggestedCareer } from '../interfaces/onboarding.interface';
import { ContinueFooter } from './continue-footer';
import { QuestionHeading } from './question-heading';

const revealStaggerMs = 120;

export interface DiscoveryResultProps {
  suggestions: SuggestedCareer[];
  onOpen: (careerId: string) => void;
  onRedo: () => void;
  onSeeAll: () => void;
  onBack: (() => void) | undefined;
}

export function DiscoveryResult({
  suggestions,
  onOpen,
  onRedo,
  onSeeAll,
  onBack,
}: DiscoveryResultProps) {
  const { t } = useTranslation('onboarding');
  const top = suggestions[0];
  return (
    <>
      <QuestionHeading
        kicker={t('suggestions.kicker')}
        title={t('suggestions.title')}
        lead={t('suggestions.lead')}
      />
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {suggestions.map(({ career, reasons }, index) => (
          <li
            key={career.id}
            className="animate-sheet"
            style={{ animationDelay: `${index * revealStaggerMs}ms` }}
          >
            <Card tone={index === 0 ? 'tealTint' : 'default'} padding="sm" className="gap-3">
              <span className="flex flex-wrap items-center gap-2.5">
                <span className="font-display text-t2 font-extrabold">{career.name}</span>
                {index === 0 ? (
                  <Chip tone="white" icon="star">
                    {t('suggestions.top')}
                  </Chip>
                ) : null}
              </span>
              <p className="text-body text-ink-2">{career.summary}</p>
              {reasons.length > 0 ? (
                <div className="flex flex-col gap-1">
                  <span className="text-kick font-semibold text-muted">
                    {t('suggestions.because')}
                  </span>
                  <ul className="m-0 flex list-none flex-col gap-1 p-0">
                    {reasons.map((reason) => (
                      <li key={reason} className="flex items-start gap-2 text-sm text-ink-2">
                        <Icon name="check" size={16} className="mt-0.5 text-teal-deep" />
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <Button
                size="sm"
                variant="secondary"
                className="self-start"
                onClick={() => {
                  onOpen(career.id);
                }}
              >
                {t('suggestions.details')}
                <Icon name="chevronRight" size={18} />
              </Button>
            </Card>
          </li>
        ))}
      </ol>
      <ContinueFooter
        label={t('suggestions.pickTop', { career: top?.career.name ?? '' })}
        ready={top !== undefined}
        onBack={onBack}
        onContinue={() => {
          if (top) onOpen(top.career.id);
        }}
      >
        <Button variant="ghost" onClick={onRedo}>
          <Icon name="refresh" size={18} />
          {t('suggestions.redo')}
        </Button>
        <Button variant="secondary" onClick={onSeeAll}>
          {t('suggestions.seeAll')}
        </Button>
      </ContinueFooter>
    </>
  );
}
