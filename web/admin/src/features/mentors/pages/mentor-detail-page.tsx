import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { Dialog } from '@/shared/ui/dialog';
import { StatePanel } from '@/shared/ui/state-panel';
import { TextField } from '@/shared/ui/text-field';
import { useMentorDetail } from '../hooks/use-mentor-detail';

const checkFields = ['linkedinMatches', 'roleConfirmed', 'motivationAdequate'] as const;

function safeLink(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}

export function MentorDetailPage({ userId }: { userId: string }) {
  const { t } = useTranslation('adminMentors');
  const vm = useMentorDetail(userId);
  if (vm.query.isPending)
    return (
      <AdminPage title={t('request')}>
        <p role="status">{t('loading')}</p>
      </AdminPage>
    );
  if (vm.query.isError)
    return (
      <AdminPage title={t('request')}>
        <StatePanel
          icon="warning"
          title={t('error')}
          description={t('failure')}
          actionLabel={t('retry')}
          onAction={() => void vm.query.refetch()}
        />
      </AdminPage>
    );
  const mentor = vm.query.data;
  const linkedin = safeLink(mentor.linkedinUrl);
  return (
    <AdminPage
      title={mentor.name}
      kicker={t('request')}
      actions={
        <Chip
          tone={
            mentor.status === 'pending' ? 'brasa' : mentor.status === 'verified' ? 'teal' : 'erro'
          }
        >
          {mentor.status === 'pending' && mentor.dueAt
            ? t('dueAt', { date: formatDate(mentor.dueAt) })
            : t(mentor.status)}
        </Chip>
      }
    >
      <Link to="/mentores" className="font-bold text-teal-deep">
        {t('back')}
      </Link>
      {vm.failure && (
        <div role="alert" className="rounded-16 bg-erro-tint p-4 text-erro-deep">
          {t(`failures.${vm.failure}`)}
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-5">
          <h2 className="text-t2 font-extrabold">{mentor.name}</h2>
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-sm text-muted">{t('position')}</dt>
              <dd className="font-bold">{mentor.jobTitle}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{t('email')}</dt>
              <dd className="font-bold break-all">{mentor.email}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{t('linkedin')}</dt>
              <dd className="font-bold break-all">
                {linkedin ? (
                  <a
                    href={linkedin}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-teal-deep"
                  >
                    {linkedin}
                  </a>
                ) : (
                  mentor.linkedinUrl
                )}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{t('sent')}</dt>
              <dd className="font-bold">{formatDateTime(mentor.submittedAt)}</dd>
            </div>
          </dl>
          <h3 className="text-t3 font-bold">{t('motivation')}</h3>
          <p>{mentor.reason}</p>
        </Card>
        <Card className="flex flex-col gap-5">
          <h2 className="text-t2 font-extrabold">{t('checklist')}</h2>
          <p className="text-ink-2">{t('required')}</p>
          {checkFields.map((key) => (
            <label key={key} className="flex min-h-14 items-center gap-3 font-bold">
              <input
                type="checkbox"
                className="h-6 w-6 accent-teal-deep"
                disabled={mentor.status !== 'pending'}
                {...vm.form.register(key)}
              />
              {t(`check.${key}`)}
            </label>
          ))}
        </Card>
      </div>
      <Card className="flex flex-wrap items-center justify-between gap-5">
        <div>
          <h2 className="text-t2 font-extrabold">
            {t(mentor.status === 'pending' ? 'decision' : 'result')}
          </h2>
          <p className="text-ink-2">
            {mentor.status === 'pending' ? t('decisionLead') : t(mentor.status)}
          </p>
          {mentor.status === 'refused' && mentor.retryAvailableAt ? (
            <p className="text-sm text-muted">
              {t('retryAt', { date: formatDate(mentor.retryAvailableAt) })}
            </p>
          ) : null}
        </div>
        {mentor.status === 'pending' ? (
          <div className="flex gap-3">
            <Button
              variant="dangerSoft"
              onClick={() => {
                vm.setDialog('refused');
              }}
            >
              {t('refuse')}
            </Button>
            <Button
              disabled={!vm.canApprove}
              onClick={() => {
                vm.setDialog('verified');
              }}
            >
              {t('approve')}
            </Button>
          </div>
        ) : vm.canUndo ? (
          <Button variant="secondary" loading={vm.undoPending} onClick={vm.undo}>
            {t('undo')}
          </Button>
        ) : null}
      </Card>
      {mentor.decisions.length > 0 && (
        <Card className="flex flex-col gap-4">
          <h2 className="text-t2 font-extrabold">{t('history')}</h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {mentor.decisions.map((entry) => (
              <li key={entry.id} className="flex flex-col gap-1">
                <strong>{t(`decisionLabel.${entry.decision}`)}</strong>
                <span className="text-sm text-muted">
                  {t('byOn', {
                    name: entry.actor.name ?? t('teamMember'),
                    date: formatDateTime(entry.decidedAt),
                  })}
                </span>
                {entry.reason ? <p className="m-0">{entry.reason}</p> : null}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Dialog
        open={vm.dialog !== null}
        onClose={() => {
          vm.setDialog(null);
        }}
        title={t(vm.dialog === 'verified' ? 'approveTitle' : 'refuseTitle')}
        description={t(vm.dialog === 'verified' ? 'approveLead' : 'reasonHint')}
      >
        <form
          onSubmit={(event) => {
            void vm.submit(event);
          }}
          noValidate
          className="flex flex-col gap-5"
        >
          <TextField
            label={vm.dialog === 'verified' ? t('reasonOptional') : t('reason')}
            error={vm.form.formState.errors.reason ? t('reasonHint') : undefined}
            {...vm.form.register('reason')}
          />
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              onClick={() => {
                vm.setDialog(null);
              }}
            >
              {t('cancel')}
            </Button>
            <Button type="submit" loading={vm.pending}>
              {t('confirm')}
            </Button>
          </div>
        </form>
      </Dialog>
    </AdminPage>
  );
}
