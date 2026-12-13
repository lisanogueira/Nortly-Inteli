import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { StepUpDialog } from '@admin/features/auth';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { Button } from '@/shared/ui/button';
import { Chip } from '@/shared/ui/chip';
import { Dialog } from '@/shared/ui/dialog';
import { useToast } from '@/shared/ui/toast-context';
import { ConflictBanner } from '../components/conflict-banner';
import { EditorForm } from '../components/editor-form';
import { ImportDialog } from '../components/import-dialog';
import { IssuesPanel } from '../components/issues-panel';
import { PreviewPanel } from '../components/preview-panel';
import { PublishDialog } from '../components/publish-dialog';
import { useDraft } from '../hooks/use-draft';
import { useDraftImport } from '../hooks/use-draft-import';
import { useDraftPublish } from '../hooks/use-draft-publish';
import type { DraftView } from '../interfaces/draft.interface';

export function DraftWorkspace({
  draft,
  careerHasRevision,
}: {
  draft: DraftView;
  careerHasRevision: boolean;
}) {
  const { t } = useTranslation('adminTrails');
  const vm = useDraft(draft, careerHasRevision);
  const toast = useToast();
  const importer = useDraftImport(vm.form, draft.careerId, careerHasRevision, () => {
    vm.setSelected(0);
    toast.success(t('imported'));
  });
  const publication = useDraftPublish({
    draftId: draft.id,
    careerId: draft.careerId,
    version: vm.version,
  });
  const publishIssuesShown =
    publication.blocked.length > 0 ? publication.blocked : vm.dirty ? [] : vm.issues;
  return (
    <AdminPage
      title={t('editor')}
      kicker={t('editorKicker')}
      actions={
        <div className="flex flex-wrap gap-2">
          <Button
            variant="dangerSoft"
            size="sm"
            onClick={() => {
              vm.setDiscarding(true);
            }}
          >
            {t('discard')}
          </Button>
          <Button variant="white" size="sm" onClick={importer.openDialog}>
            {t('importOpen')}
          </Button>
          <Button
            variant="white"
            size="sm"
            onClick={() => {
              publication.setPreviewOpen(true);
            }}
          >
            {t('preview')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={vm.saving}
            onClick={() => void vm.submit()}
          >
            {t('save')}
          </Button>
          <Button size="sm" onClick={publication.openPublish}>
            {t('publish')}
          </Button>
        </div>
      }
    >
      <Link
        to="/trilhas/carreiras/$careerId"
        params={{ careerId: draft.careerId }}
        className="font-bold text-teal-deep"
      >
        {t('backToCareer')}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <Chip tone="brasa">{t('draftVersion', { version: vm.version })}</Chip>
        {vm.dirty ? <Chip tone="azul">{t('unsaved')}</Chip> : null}
        <span className="text-sm text-muted">{t('draftBasedOn')}</span>
      </div>
      {vm.conflict ? (
        <ConflictBanner
          canKeep={vm.conflict.version !== null}
          canUseServer={vm.conflict.server !== null}
          pending={vm.saving}
          onKeep={() => void vm.keepMine()}
          onUseServer={vm.useServer}
        />
      ) : null}
      <IssuesPanel issues={vm.issues} source={vm.issueSource} onSelectStage={vm.setSelected} />
      <EditorForm form={vm.form} selected={vm.selected} onSelect={vm.setSelected} />
      <PreviewPanel
        open={publication.previewOpen}
        onClose={() => {
          publication.setPreviewOpen(false);
        }}
        loading={publication.preview.isPending}
        failed={publication.preview.isError}
        dirty={vm.dirty}
        preview={publication.preview.data}
      />
      <PublishDialog
        open={publication.publishOpen}
        onClose={publication.closePublish}
        form={publication.form}
        issues={publishIssuesShown}
        failureKey={publication.failureKey}
        dirty={vm.dirty}
        pending={publication.pending}
        onSubmit={(event) => {
          void publication.submit(event);
        }}
      />
      <ImportDialog model={importer} />
      <StepUpDialog model={publication.stepUp} />
      <Dialog
        open={vm.discarding}
        onClose={() => {
          vm.setDiscarding(false);
        }}
        title={t('discardTitle')}
        description={t('discardLead')}
      >
        <Button variant="danger" loading={vm.discardPending} onClick={vm.discard}>
          {t('discardConfirm')}
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            vm.setDiscarding(false);
          }}
        >
          {t('cancel')}
        </Button>
      </Dialog>
    </AdminPage>
  );
}
