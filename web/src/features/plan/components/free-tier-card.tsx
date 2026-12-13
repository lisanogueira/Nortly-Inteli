import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { FeatureList } from '@/shared/ui/feature-list';

export interface FreeTierCardProps {
  current: boolean;
  freeLimit: number;
  actions?: ReactNode;
}

export function FreeTierCard({ current, freeLimit, actions }: FreeTierCardProps) {
  const { t } = useTranslation('plan');
  return (
    <Card padding="lg" className="min-w-0 flex-1">
      {current ? (
        <Chip tone="neutral" className="self-start">
          {t('tiers.current')}
        </Chip>
      ) : null}
      <h2 className="text-t1 font-extrabold">{t('tiers.free.title')}</h2>
      <div className="flex items-baseline gap-2.5">
        <span className="font-display text-hero font-extrabold">{t('tiers.free.price')}</span>
        <span className="text-sm text-muted">{t('tiers.free.suffix')}</span>
      </div>
      <FeatureList
        tone="free"
        items={[
          t('tiers.free.trail'),
          t('tiers.free.community'),
          t('tiers.free.streak'),
          t('tiers.free.limit', { count: freeLimit }),
        ]}
      />
      {actions ? <div className="mt-auto flex flex-col gap-3">{actions}</div> : null}
    </Card>
  );
}
