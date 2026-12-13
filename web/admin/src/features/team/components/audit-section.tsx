import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { StatePanel } from '@/shared/ui/state-panel';
import { TextField } from '@/shared/ui/text-field';
import { auditTargetsPtBr } from '@admin/shared/i18n/audit-targets';
import { useAuditTargetLabel } from '@admin/shared/lib/use-audit-target-label';
import { useAudit } from '../hooks/use-audit';
import { AuditTable } from './audit-table';

const targetTypes = Object.keys(auditTargetsPtBr);

export function AuditSection() {
  const { t } = useTranslation('adminTeam');
  const model = useAudit();
  const targetLabel = useAuditTargetLabel();
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div className="grid gap-3 md:grid-cols-4">
        <TextField
          label={t('action')}
          value={model.filters.action}
          onChange={(event) => {
            model.setFilter('action', event.target.value);
          }}
        />
        <label className="flex flex-col gap-1.5 text-lab font-bold">
          {t('target')}
          <select
            value={model.filters.targetType}
            onChange={(event) => {
              model.setFilter('targetType', event.target.value);
            }}
            className="min-h-14 rounded-16 border-2 border-control bg-surface px-3 font-normal"
          >
            <option value="">{t('allTargets')}</option>
            {targetTypes.map((type) => (
              <option key={type} value={type}>
                {targetLabel(type)}
              </option>
            ))}
          </select>
        </label>
        <TextField
          label={t('from')}
          type="date"
          value={model.filters.from}
          onChange={(event) => {
            model.setFilter('from', event.target.value);
          }}
        />
        <TextField
          label={t('to')}
          type="date"
          value={model.filters.to}
          onChange={(event) => {
            model.setFilter('to', event.target.value);
          }}
        />
      </div>
      {model.status === 'loading' ? (
        <p role="status">{t('loading')}</p>
      ) : model.status === 'error' ? (
        <StatePanel
          icon="warning"
          title={t('error')}
          description={t('errorBody')}
          actionLabel={t('retry')}
          onAction={() => void model.query.refetch()}
        />
      ) : model.status === 'empty' ? (
        <p>{t('noAudit')}</p>
      ) : (
        <>
          <AuditTable events={model.events} />
          {model.query.hasNextPage && (
            <Button
              variant="secondary"
              loading={model.query.isFetchingNextPage}
              onClick={() => void model.query.fetchNextPage()}
            >
              {t('loadMore')}
            </Button>
          )}
        </>
      )}
      <p className="text-sm text-muted">{t('readonly')}</p>
    </section>
  );
}
