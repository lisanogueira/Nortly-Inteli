import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import type { CaseListFilters, CaseStatus, CaseTargetType } from '../interfaces/case.interface';

const statuses: CaseStatus[] = ['open', 'resolved'];
const targets: CaseTargetType[] = ['post', 'reply', 'room', 'member', 'recommendation'];

interface CaseFiltersProps {
  filters: CaseListFilters;
  onChange: (patch: Partial<CaseListFilters>) => void;
}

export function CaseFilters({ filters, onChange }: CaseFiltersProps) {
  const { t } = useTranslation('adminModeration');
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" aria-label={t('filter')}>
        {statuses.map((status) => (
          <Button
            key={status}
            size="sm"
            variant={filters.status === status ? 'ink' : 'white'}
            aria-pressed={filters.status === status}
            onClick={() => {
              onChange({ status, overdue: status === 'open' ? filters.overdue : false });
            }}
          >
            {t(`filters.${status}`)}
          </Button>
        ))}
        {filters.status === 'open' ? (
          <Button
            size="sm"
            variant={filters.overdue ? 'ink' : 'white'}
            aria-pressed={filters.overdue}
            onClick={() => {
              onChange({ overdue: !filters.overdue });
            }}
          >
            {t('filters.overdue')}
          </Button>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2" aria-label={t('targetFilter')}>
        <Button
          size="sm"
          variant={filters.targetType === null ? 'ink' : 'white'}
          aria-pressed={filters.targetType === null}
          onClick={() => {
            onChange({ targetType: null });
          }}
        >
          {t('filters.all')}
        </Button>
        {targets.map((target) => (
          <Button
            key={target}
            size="sm"
            variant={filters.targetType === target ? 'ink' : 'white'}
            aria-pressed={filters.targetType === target}
            onClick={() => {
              onChange({ targetType: target });
            }}
          >
            {t(`targets.${target}`)}
          </Button>
        ))}
      </div>
    </div>
  );
}
