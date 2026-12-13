import { useTranslation } from 'react-i18next';
import type { PlanTier } from '@/features/auth';
import { Chip } from '@/shared/ui/chip';
import type { ToolUsage } from '../interfaces/ai-tools.interface';

export interface UsageChipProps {
  usage: ToolUsage;
  tier: PlanTier;
  className?: string | undefined;
}

export function UsageChip({ usage, tier, className }: UsageChipProps) {
  const { t } = useTranslation('aiTools');
  const extra = className ? { className } : {};
  if (usage.remaining === 0) {
    return (
      <Chip tone="neutral" {...extra}>
        {t('usage.used')}
      </Chip>
    );
  }
  return (
    <Chip tone="teal" {...extra}>
      {tier === 'paid'
        ? t('usage.paid', { count: usage.remaining })
        : t('usage.free', { count: usage.remaining })}
    </Chip>
  );
}
