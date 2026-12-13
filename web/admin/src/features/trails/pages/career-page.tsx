import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { StepUpDialog } from '@admin/features/auth';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { StatePanel } from '@/shared/ui/state-panel';
import { CareerStateChip } from '../components/career-table';
import { DraftList } from '../components/draft-list';
import { RevisionsPanel } from '../components/revisions-panel';
import { UnpublishDialog } from '../components/unpublish-dialog';
import { useCareer } from '../hooks/use-career';
import { useCareerPublication } from '../hooks/use-career-publication';

export function CareerPage({ careerId }: { careerId: string }) {
  const { t } = useTranslation('adminTrails');
  const vm = useCareer(careerId);
  const publication = useCareerPublication(careerId);
  if (!vm.founder)
    return (
      <AdminPage title={t('careerPage')}>
        <StatePanel
          icon="lock"
          title={t('noCatalogPermission')}
          description={t('noCatalogPermissionLead')}
        />
      </AdminPage>
    );
  if (vm.query.isPending)
    return (
      <AdminPage title={t('careerPage')}>
        <p role="status">{t('loading')}</p>
      </AdminPage>
    );
  if (vm.query.isError)
    return (
      <AdminPage title={t('careerPage')}>
        <StatePanel
          icon="warning"
          title={t('error')}
          description={t('failure')}
          actionLabel={t('retry')}
          onAction={() => void vm.query.refetch()}
        />
      </AdminPage>
    );
  const career = vm.query.data;
  return (
    <AdminPage
      title={career.name}
      kicker={t('careerPage')}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <CareerStateChip state={career.state} />
          {career.state === 'live' ? (
            <Button
              variant="dangerSoft"
              size="sm"
              onClick={() => {
                publication.setUnpublishing(true);
              }}
            >
              {t('unpublish')}
            </Button>
          ) : null}
          {career.state === 'paused' ? (
            <Button
              size="sm"
              loading={publication.republishPending}
              onClick={publication.republish}
            >
              {t('republish')}
            </Button>
          ) : null}
        </div>
      }
    >
      <Link to="/trilhas" className="font-bold text-teal-deep">
        {t('backToCareers')}
      </Link>
      <RevisionsPanel
        revisions={career.revisions}
        restoring={vm.newDraft.isPending}
        onRestore={(revisionId) => {
          vm.newDraft.mutate(revisionId);
        }}
      />
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-t2 font-extrabold">{t('drafts')}</h2>
          <Button
            variant="secondary"
            size="sm"
            loading={vm.newDraft.isPending}
            onClick={() => {
              vm.newDraft.mutate(undefined);
            }}
          >
            {t('newDraft')}
          </Button>
        </div>
        {career.drafts.length === 0 ? (
          <p className="text-ink-2">{t('draftsEmptyLead')}</p>
        ) : (
          <DraftList drafts={career.drafts} />
        )}
      </Card>
      <UnpublishDialog
        open={publication.unpublishing}
        onClose={() => {
          publication.setUnpublishing(false);
        }}
        form={publication.form}
        pending={publication.unpublishPending}
        onSubmit={(event) => {
          void publication.submitUnpublish(event);
        }}
      />
      <StepUpDialog model={publication.stepUp} />
    </AdminPage>
  );
}
