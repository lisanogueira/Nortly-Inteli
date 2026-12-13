import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { formatDateTime } from '@/shared/lib/format';
import { useNoticeActions } from '../hooks/use-notice-actions';
import type { Notice, Settings } from '../interfaces/settings.interface';
import { FailureAlert } from './failure-alert';
import { NoticeForm } from './notice-form';

function NoticeCard({ notice, children }: { notice: Notice; children?: ReactNode }) {
  const { t } = useTranslation('adminSettings');
  const stamp = notice.publishedAt ?? notice.retiredAt;
  return (
    <div className="flex flex-col gap-2 rounded-20 bg-sunken p-5">
      <span className="font-bold text-teal-deep">{t(`status.${notice.status}`)}</span>
      <strong className="break-words">{notice.title}</strong>
      <p className="break-words text-ink-2">{notice.text}</p>
      {stamp ? <p className="text-sm text-muted">{formatDateTime(stamp)}</p> : null}
      {children ? <div className="flex flex-wrap gap-3">{children}</div> : null}
    </div>
  );
}

export function NoticeSection({ settings }: { settings: Settings }) {
  const { t } = useTranslation('adminSettings');
  const model = useNoticeActions();
  const { published, drafts, retired } = settings;
  return (
    <section className="flex flex-col gap-5 rounded-28 bg-surface p-7">
      <h2 className="text-t3 font-bold">{t('notice')}</h2>
      <p className="text-sm text-muted">{t('noticeLead')}</p>
      <FailureAlert failureKey={model.failureKey} />
      {published ? (
        <NoticeCard notice={published}>
          <Button
            variant="secondary"
            disabled={model.pending}
            onClick={() => {
              model.setRetiring(published);
            }}
          >
            {t('retire')}
          </Button>
        </NoticeCard>
      ) : (
        <p className="text-muted">{t('noPublished')}</p>
      )}
      {drafts.map((notice) => (
        <NoticeCard key={notice.id} notice={notice}>
          <Button
            disabled={model.pending}
            onClick={() => {
              model.setPublishing(notice);
            }}
          >
            {t('publish')}
          </Button>
          <Button
            variant="secondary"
            disabled={model.pending}
            onClick={() => {
              model.setEditing(notice);
            }}
          >
            {t('edit')}
          </Button>
        </NoticeCard>
      ))}
      <h3 className="font-bold">{t('newDraft')}</h3>
      <NoticeForm submitLabel={t('saveDraft')} pending={model.pending} onSubmit={model.create} />
      {retired.length > 0 ? <h3 className="font-bold">{t('history')}</h3> : null}
      {retired.map((notice) => (
        <NoticeCard key={notice.id} notice={notice} />
      ))}
      <Dialog
        open={model.editing !== null}
        title={t('editDraft')}
        onClose={() => {
          model.setEditing(null);
        }}
      >
        {model.editing ? (
          <NoticeForm
            key={model.editing.id}
            initial={{ title: model.editing.title, text: model.editing.text }}
            submitLabel={t('save')}
            pending={model.pending}
            onSubmit={(values) => {
              if (model.editing) model.edit(model.editing, values);
            }}
          />
        ) : null}
      </Dialog>
      <Dialog
        open={model.publishing !== null}
        title={t('publishTitle')}
        description={published ? t('publishReplaces') : t('publishLead')}
        onClose={() => {
          model.setPublishing(null);
        }}
      >
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            disabled={model.pending}
            onClick={() => {
              model.setPublishing(null);
            }}
          >
            {t('cancel')}
          </Button>
          <Button
            loading={model.pending}
            onClick={() => {
              if (model.publishing) model.publish(model.publishing);
            }}
          >
            {t('publish')}
          </Button>
        </div>
      </Dialog>
      <Dialog
        open={model.retiring !== null}
        title={t('retireTitle')}
        description={t('retireLead')}
        onClose={() => {
          model.setRetiring(null);
        }}
      >
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            disabled={model.pending}
            onClick={() => {
              model.setRetiring(null);
            }}
          >
            {t('cancel')}
          </Button>
          <Button
            loading={model.pending}
            onClick={() => {
              if (model.retiring) model.retire(model.retiring);
            }}
          >
            {t('retire')}
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
