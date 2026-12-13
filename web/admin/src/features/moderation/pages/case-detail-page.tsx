import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { Button } from '@/shared/ui/button';
import { formatDateTime } from '@/shared/lib/format';
import { CaseDecisionForm } from '../components/case-decision-form';
import { CaseDeadlineChip } from '../components/case-deadline-chip';
import { CaseHistory } from '../components/case-history';
import { CaseTargetPanel } from '../components/case-target-panel';
import { QueryState } from '../components/query-state';
import { useCaseDecision } from '../hooks/use-case-decision';
import { useCaseDetail } from '../hooks/use-case-detail';
import type { CaseDetail } from '../interfaces/case.interface';

function CaseContent({ item }: { item: CaseDetail }) {
  const { t } = useTranslation('adminModeration');
  const decision = useCaseDecision(item);
  return (
    <AdminPage
      title={t(`targets.${item.targetType}`)}
      kicker={t('detailKicker')}
      actions={
        <>
          <CaseDeadlineChip item={item} />
          <Link to="/denuncias" className="font-bold text-teal-deep underline">
            {t('back')}
          </Link>
        </>
      }
    >
      <div className="grid gap-5 xl:grid-cols-2">
        <CaseTargetPanel item={item} />
        {item.status === 'open' && item.allowedActions.length > 0 ? (
          <CaseDecisionForm model={decision} actions={item.allowedActions} />
        ) : (
          <section className="flex flex-col gap-4 rounded-28 bg-teal-tint p-6">
            <h2 className="text-t2 font-bold">{t('resolved')}</h2>
            {decision.failureKey ? (
              <p role="alert" className="text-erro-deep">
                {t(`failures.${decision.failureKey}`)}
              </p>
            ) : null}
            {item.undo && decision.canUndo ? (
              <>
                <p>{t('undoUntil', { date: formatDateTime(item.undo.until) })}</p>
                <Button variant="secondary" loading={decision.undoPending} onClick={decision.undo}>
                  {t('undo')}
                </Button>
              </>
            ) : null}
          </section>
        )}
      </div>
      <CaseHistory decisions={item.decisions} />
    </AdminPage>
  );
}

export function CaseDetailPage({ caseId }: { caseId: string }) {
  const { t } = useTranslation('adminModeration');
  const model = useCaseDetail(caseId);
  if (model.status !== 'success')
    return (
      <AdminPage title={t('detailKicker')}>
        <QueryState
          status={model.status}
          {...(model.status === 'error' ? { retry: model.retry } : {})}
        />
      </AdminPage>
    );
  return <CaseContent item={model.item} />;
}
