import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import type { IconName } from '@/shared/ui/icon-registry';

const cards: { key: 'refund' | 'cancel' | 'billing'; icon: IconName }[] = [
  { key: 'refund', icon: 'shield' },
  { key: 'cancel', icon: 'close' },
  { key: 'billing', icon: 'card' },
];

export interface InfoCardsProps {
  refundDays: number;
}

export function InfoCards({ refundDays }: InfoCardsProps) {
  const { t } = useTranslation('plan');
  return (
    <div className="flex flex-col gap-5 md:flex-row">
      {cards.map((card) => (
        <Card key={card.key} className="min-w-0 flex-1 gap-1.5">
          <Icon name={card.icon} size={24} className="text-ink-2" />
          <span className="text-lab font-bold">
            {t(`info.${card.key}.title`, { days: refundDays })}
          </span>
          <span className="text-sm text-muted">{t(`info.${card.key}.body`)}</span>
        </Card>
      ))}
    </div>
  );
}
