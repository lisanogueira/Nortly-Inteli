import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';
import { formatDateTime } from '@/shared/lib/format';
import type { CaseListItem } from '../interfaces/case.interface';

export function CaseDeadlineChip({ item }: { item: CaseListItem }) {
  const { t } = useTranslation('adminModeration');
  if (item.status === 'resolved')
    return <Chip tone="teal">{t(`resolutions.${item.resolution ?? 'none'}`)}</Chip>;
  return (
    <Chip tone={item.overdue ? 'erro' : 'brasa'}>
      {t(item.overdue ? 'overdueAt' : 'dueAt', { date: formatDateTime(item.dueAt) })}
    </Chip>
  );
}
