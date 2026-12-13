import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AdminPage } from '@admin/shared/ui/admin-page';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Dialog } from '@/shared/ui/dialog';
import { StatePanel } from '@/shared/ui/state-panel';
import { TextField } from '@/shared/ui/text-field';
import { ProposalStatusChip } from '../components/proposal-status-chip';
import { StepUpDialog } from '@admin/features/auth';
import { useProposalConvert } from '../hooks/use-proposal-convert';
import { useProposalDecision } from '../hooks/use-proposal-decision';

const dialogTitles = {
  approved: 'approveTitle',
  adjust: 'adjustTitle',
  refused: 'refuseTitle',
} as const;

export function TrailReviewPage({ trailId }: { trailId: string }) {
  const { t } = useTranslation('adminTrails');
  const vm = useProposalDecision(trailId);
  const convert = useProposalConvert(trailId);
  if (vm.query.isPending)
    return (
      <AdminPage title={t('reviewTitle')}>
        <p role="status">{t('loading')}</p>
      </AdminPage>
    );
  if (vm.query.isError)
    return (
      <AdminPage title={t('reviewTitle')}>
        <StatePanel
          icon="warning"
          title={t('error')}
          description={t('failure')}
          actionLabel={t('retry')}
          onAction={() => void vm.query.refetch()}
        />
      </AdminPage>
    );
  const proposal = vm.query.data;
  const approving = vm.dialog === 'approved';
  return (
    <AdminPage
      title={proposal.name}
      kicker={t('reviewTitle')}
      actions={<ProposalStatusChip status={proposal.status} />}
    >
      <Link to="/trilhas" className="font-bold text-teal-deep">
        {t('back')}
      </Link>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-t2 font-extrabold">{proposal.name}</h2>
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className="text-sm text-muted">{t('mentor')}</dt>
              <dd className="font-bold">{proposal.mentor.name}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{t('career')}</dt>
              <dd className="font-bold">{proposal.career.name}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">{t('sent')}</dt>
              <dd className="font-bold">{formatDateTime(proposal.submittedAt)}</dd>
            </div>
          </dl>
          <h3 className="text-t3 font-bold">{t('steps')}</h3>
          <ol className="m-0 flex list-decimal flex-col gap-2 pl-6">
            {proposal.steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </Card>
        <Card className="flex flex-col gap-4">
          <h2 className="text-t2 font-extrabold">{t('previous')}</h2>
          {proposal.previous.length === 0 ? (
            <p className="text-ink-2">{t('proposalsEmpty')}</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {proposal.previous.map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <span>{formatDate(item.submittedAt)}</span>
                  <span className="font-bold">{item.status}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card className="flex flex-col gap-4">
        <h2 className="text-t2 font-extrabold">
          {t(proposal.decidable ? 'decision' : 'decisionResult')}
        </h2>
        <p className="text-ink-2">
          {proposal.decidable ? t('decisionLead') : t(`proposalStatus.${proposal.status}`)}
        </p>
        {proposal.lastMessage ? (
          <div className="rounded-16 bg-sunken p-4">
            <p className="text-sm text-muted">{t('feedbackTitle')}</p>
            <p>{proposal.lastMessage}</p>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-3">
          {proposal.decidable ? (
            <>
              <Button
                variant="dangerSoft"
                onClick={() => {
                  vm.setDialog('refused');
                }}
              >
                {t('refuse')}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  vm.setDialog('adjust');
                }}
              >
                {t('requestAdjust')}
              </Button>
              <Button
                onClick={() => {
                  vm.setDialog('approved');
                }}
              >
                {t('approve')}
              </Button>
            </>
          ) : vm.canUndo ? (
            <Button variant="secondary" loading={vm.undoPending} onClick={vm.undo}>
              {t('undo')}
            </Button>
          ) : null}
        </div>
        {vm.failureKey && vm.dialog === null ? (
          <div role="alert" className="rounded-16 bg-erro-tint p-4 text-erro-deep">
            {t(`failures.${vm.failureKey}`)}
          </div>
        ) : null}
      </Card>
      {convert.founder && (proposal.convertible || proposal.draftId) ? (
        <Card className="flex flex-col gap-4">
          <h2 className="text-t2 font-extrabold">{t('convert')}</h2>
          <p className="text-ink-2">{proposal.draftId ? t('convertedDraft') : t('convertLead')}</p>
          <div className="flex flex-wrap gap-3">
            {proposal.draftId ? (
              <Button
                variant="secondary"
                onClick={() => {
                  if (proposal.draftId) convert.openDraft(proposal.draftId);
                }}
              >
                {t('openDraft')}
              </Button>
            ) : (
              <Button
                loading={convert.pending}
                onClick={() => {
                  convert.convert(proposal.version);
                }}
              >
                {t('convert')}
              </Button>
            )}
          </div>
        </Card>
      ) : null}
      {proposal.decisions.length > 0 ? (
        <Card className="flex flex-col gap-4">
          <h2 className="text-t2 font-extrabold">{t('history')}</h2>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {proposal.decisions.map((entry) => (
              <li key={entry.id} className="flex flex-col gap-1">
                <strong>
                  {t(`decisionLabel.${entry.decision}`, { defaultValue: entry.decision })}
                </strong>
                <span className="text-sm text-muted">
                  {t('byOn', {
                    name: entry.actor.name ?? t('teamMember'),
                    date: formatDateTime(entry.decidedAt),
                  })}
                </span>
                {entry.message ? <p className="m-0">{entry.message}</p> : null}
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <Dialog
        open={vm.dialog !== null}
        onClose={() => {
          vm.setDialog(null);
        }}
        title={t(dialogTitles[vm.dialog ?? 'approved'])}
        description={approving ? t('approveLead') : t('messageHint')}
      >
        <form
          onSubmit={(event) => {
            void vm.submit(event);
          }}
          noValidate
          className="flex flex-col gap-5"
        >
          {vm.failureKey ? (
            <div role="alert" className="rounded-16 bg-erro-tint p-4 text-erro-deep">
              {t(`failures.${vm.failureKey}`)}
            </div>
          ) : null}
          <TextField
            label={approving ? t('messageOptional') : t('message')}
            error={vm.form.formState.errors.message ? t('messageRequired') : undefined}
            {...vm.form.register('message')}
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
      <StepUpDialog model={convert.stepUp} />
    </AdminPage>
  );
}
