import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { StatePanel } from '@/shared/ui/state-panel';
import { StepUpDialog, useAdminSession } from '@admin/features/auth';
import { useTeam } from '../hooks/use-team';
import { useTeamActions } from '../hooks/use-team-actions';
import { FailureAlert } from './failure-alert';
import { InvitationForm } from './invitation-form';
import { InviteList } from './invite-list';
import { MemberDialog } from './member-dialog';
import { MemberList } from './member-list';

export function TeamSection() {
  const { t } = useTranslation('adminTeam');
  const { session } = useAdminSession();
  const state = useTeam();
  const model = useTeamActions();
  if (state.status === 'loading') return <p role="status">{t('loading')}</p>;
  if (state.status === 'error' || state.status === 'empty')
    return (
      <StatePanel
        icon="offline"
        title={t(state.status === 'error' ? 'error' : 'empty')}
        description={t('errorBody')}
        actionLabel={t('retry')}
        onAction={state.retry}
      />
    );
  return (
    <section className="flex flex-col gap-6 rounded-28 bg-surface p-7">
      <div>
        <Button
          onClick={() => {
            model.open({ kind: 'invite' });
          }}
        >
          {t('invite')}
        </Button>
      </div>
      {model.dialog === null ? <FailureAlert failureKey={model.failureKey} /> : null}
      <MemberList
        members={state.data.members}
        currentMemberId={session?.memberId ?? null}
        model={model}
      />
      <InviteList invites={state.data.invites} model={model} />
      <Dialog open={model.dialog?.kind === 'invite'} title={t('invite')} onClose={model.close}>
        <FailureAlert failureKey={model.failureKey} />
        <InvitationForm
          pending={model.pending}
          onSubmit={(values) => {
            model.send({ kind: 'invite', values });
          }}
          onCancel={model.close}
        />
      </Dialog>
      <MemberDialog model={model} />
      <StepUpDialog model={model.stepUp} />
    </section>
  );
}
