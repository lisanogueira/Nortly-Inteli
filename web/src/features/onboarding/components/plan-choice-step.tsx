import { useTranslation } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { FeatureList } from '@/shared/ui/feature-list';
import { Icon } from '@/shared/ui/icon';
import { QuestionHeading } from './question-heading';

export interface PlanChoiceStepProps {
  onBack: (() => void) | undefined;
  onContinue: () => void;
  finishing: boolean;
}

export function PlanChoiceStep({ onBack, onContinue, finishing }: PlanChoiceStepProps) {
  const { t } = useTranslation('onboarding');
  const { t: plan } = useTranslation('plan');
  const freeLimit = 1;
  const paidLimit = 10;
  return (
    <div className="flex flex-col gap-5">
      <QuestionHeading kicker={t('plan.kicker')} title={t('plan.title')} lead={t('plan.lead')} />
      <div className="flex flex-col items-stretch gap-3">
        <Card
          padding="lg"
          className="min-w-0 md:grid md:grid-cols-[180px_minmax(0,1fr)] md:items-center md:gap-x-5 md:gap-y-3"
        >
          <div className="flex items-baseline justify-between gap-3 md:flex-col md:items-start">
            <h2 className="text-t1 font-extrabold">{plan('tiers.free.title')}</h2>
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-t1 font-extrabold">
                {plan('tiers.free.price')}
              </span>
              <span className="text-sm text-muted">{plan('tiers.free.suffix')}</span>
            </div>
          </div>
          <FeatureList
            tone="free"
            className="min-w-0 md:grid md:grid-cols-2 md:gap-x-4 md:gap-y-1"
            items={[
              plan('tiers.free.trail'),
              plan('tiers.free.community'),
              plan('tiers.free.streak'),
              plan('tiers.free.limit', { count: freeLimit }),
            ]}
          />
          <Button onClick={onContinue} loading={finishing} className="md:col-start-2 md:w-full">
            {plan('tiers.paid.chooseFree')}
          </Button>
        </Card>
        <Card
          tone="violet"
          padding="lg"
          className="relative min-w-0 overflow-hidden opacity-75 md:grid md:grid-cols-[180px_minmax(0,1fr)] md:items-center md:gap-x-5 md:gap-y-3"
        >
          <svg
            viewBox="0 0 180 180"
            width="180"
            height="180"
            aria-hidden="true"
            className="absolute -top-10 -right-10"
          >
            <circle cx="90" cy="90" r="80" className="fill-surface" opacity="0.45" />
          </svg>
          <div className="relative flex items-center justify-between gap-3 md:flex-col md:items-start">
            <div className="flex flex-col gap-2">
              <Chip tone="white" className="relative self-start">
                {plan('tiers.paid.unavailable')}
              </Chip>
              <h2 className="relative text-t1 font-extrabold">{plan('tiers.paid.title')}</h2>
            </div>
            <div className="relative flex items-baseline gap-2.5">
              <span className="font-display text-t1 font-extrabold">{formatCurrency(1990)}</span>
              <span>{plan('tiers.paid.suffix')}</span>
            </div>
          </div>
          <div className="relative">
            <FeatureList
              tone="paid"
              className="min-w-0 md:grid md:grid-cols-2 md:gap-x-4 md:gap-y-1"
              items={[
                plan('tiers.paid.all'),
                plan('tiers.paid.resume', { count: paidLimit }),
                plan('tiers.paid.interview'),
                plan('tiers.paid.cancel'),
              ]}
            />
          </div>
          <div className="relative flex flex-col gap-3 md:col-start-2">
            <p className="text-sm text-ink-2">{plan('tiers.paid.includedForNow')}</p>
            <Button disabled className="md:w-full">
              {plan('tiers.paid.unavailable')}
            </Button>
          </div>
        </Card>
      </div>
      {onBack ? (
        <Button variant="ghost" onClick={onBack} className="self-start">
          <Icon name="back" size={18} />
          {t('back')}
        </Button>
      ) : null}
    </div>
  );
}
