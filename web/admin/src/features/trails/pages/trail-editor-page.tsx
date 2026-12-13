import { useTranslation } from 'react-i18next';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { StatePanel } from '@/shared/ui/state-panel';
import { useDraftLoader } from '../hooks/use-draft-loader';
import { DraftWorkspace } from './draft-workspace';

export function TrailEditorPage({ draftId }: { draftId: string }) {
  const { t } = useTranslation('adminTrails');
  const vm = useDraftLoader(draftId);
  if (!vm.founder)
    return (
      <AdminPage title={t('editor')}>
        <StatePanel
          icon="lock"
          title={t('noEditorPermission')}
          description={t('noEditorPermissionLead')}
        />
      </AdminPage>
    );
  if (vm.query.isPending)
    return (
      <AdminPage title={t('editor')}>
        <p role="status">{t('loading')}</p>
      </AdminPage>
    );
  if (vm.query.isError)
    return (
      <AdminPage title={t('editor')}>
        <StatePanel
          icon="warning"
          title={t('error')}
          description={t('failure')}
          actionLabel={t('retry')}
          onAction={() => void vm.query.refetch()}
        />
      </AdminPage>
    );
  return (
    <DraftWorkspace
      key={vm.query.data.id}
      draft={vm.query.data}
      careerHasRevision={vm.careerHasRevision}
    />
  );
}
