import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { TextField } from '@/shared/ui/text-field';
import type { useTeamActions } from '../hooks/use-team-actions';
import type { TeamDialog } from '../interfaces/team.interface';
import { FailureAlert } from './failure-alert';

type MemberDialog = Exclude<TeamDialog, { kind: 'invite' }>;

export function MemberDialogContent({
  dialog,
  model,
}: {
  dialog: MemberDialog;
  model: ReturnType<typeof useTeamActions>;
}) {
  const { t } = useTranslation('adminTeam');
  const cancel = (
    <Button variant="secondary" disabled={model.pending} onClick={model.close}>
      {t('cancel')}
    </Button>
  );
  return (
    <>
      <p className="font-bold break-words">{dialog.member.email}</p>
      <FailureAlert failureKey={model.failureKey} />
      {dialog.kind === 'role' ? (
        <div className="flex flex-wrap gap-3">
          {cancel}
          <Button
            loading={model.pending}
            onClick={() => {
              model.send({ kind: 'role', member: dialog.member, role: dialog.role });
            }}
          >
            {t('confirmRole')}
          </Button>
        </div>
      ) : (
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            void model.submitReason(event);
          }}
        >
          <TextField
            label={t('reason')}
            hint={t('reasonHint')}
            {...model.form.register('reason')}
            error={model.form.formState.errors.reason ? t('reasonError') : undefined}
          />
          <div className="flex flex-wrap gap-3">
            {cancel}
            <Button type="submit" variant="danger" loading={model.pending}>
              {t(dialog.kind === 'revoke' ? 'confirmRevoke' : 'confirmResetMfa')}
            </Button>
          </div>
        </form>
      )}
    </>
  );
}

export function MemberDialog({ model }: { model: ReturnType<typeof useTeamActions> }) {
  const { t } = useTranslation('adminTeam');
  const dialog = model.dialog;
  const active = dialog && dialog.kind !== 'invite' ? dialog : null;
  return (
    <Dialog
      open={active !== null}
      title={active ? t(`dialogTitle.${active.kind}`) : ''}
      description={active ? t(`dialogLead.${active.kind}`) : undefined}
      onClose={model.close}
    >
      {active ? <MemberDialogContent dialog={active} model={model} /> : null}
    </Dialog>
  );
}
