import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format';
import { Card } from '@/shared/ui/card';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Chip } from '@/shared/ui/chip';
import { FeatureList } from '@/shared/ui/feature-list';

export interface PaidTierCardProps {
  priceCents: number;
  paidLimit: number;
  current: boolean;
  actions: ReactNode;
  unavailable?: boolean;
}

export function PaidTierCard({
  priceCents,
  paidLimit,
  current,
  actions,
  unavailable = false,
}: PaidTierCardProps) {
  const { t } = useTranslation('plan');
  return (
    <Card
      tone="violet"
      padding="lg"
      className={`relative min-w-0 flex-1 overflow-hidden ${unavailable ? 'opacity-75' : ''}`}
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
      <Chip tone="white" className="relative self-start">
        {unavailable
          ? t('tiers.paid.unavailable')
          : current
            ? t('tiers.current')
            : t('tiers.popular')}
      </Chip>
      <h2 className="relative text-t1 font-extrabold">{t('tiers.paid.title')}</h2>
      <div className="relative flex items-baseline gap-2.5">
        <span className="font-display text-hero font-extrabold">{formatCurrency(priceCents)}</span>
        <span>{t('tiers.paid.suffix')}</span>
      </div>
      <div className="relative">
        <FeatureList
          tone="paid"
          items={[
            t('tiers.paid.all'),
            t('tiers.paid.resume', { count: paidLimit }),
            t('tiers.paid.interview'),
            t('tiers.paid.cancel'),
          ]}
        />
      </div>
      <div className="relative mt-auto flex flex-col gap-3">{actions}</div>
    </Card>
  );
}

export function SubscribeLink() {
  const { t } = useTranslation('plan');
  return (
    <Link to="/plano/pagamento" className={buttonVariants()}>
      {t('tiers.paid.subscribe')}
    </Link>
  );
}
