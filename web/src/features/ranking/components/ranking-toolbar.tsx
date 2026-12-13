import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';
import { Segmented } from '@/shared/ui/segmented';
import type { RankingWeek } from '../interfaces/ranking.interface';

export interface RankingToolbarProps {
  week: RankingWeek;
  onChangeWeek: (week: RankingWeek) => void;
}

export function RankingToolbar({ week, onChangeWeek }: RankingToolbarProps) {
  const { t } = useTranslation('ranking');
  return (
    <div className="flex flex-none flex-wrap items-center justify-between gap-3">
      <Segmented
        label={t('tabs.label')}
        value={week}
        onChange={onChangeWeek}
        options={[
          { value: 'current', label: t('tabs.current') },
          { value: 'last', label: t('tabs.last') },
        ]}
      />
      <Chip icon="sun">{t('resetChip')}</Chip>
    </div>
  );
}
