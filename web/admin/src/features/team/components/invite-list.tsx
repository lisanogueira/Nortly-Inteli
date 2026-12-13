import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { formatDateTime } from '@/shared/lib/format';
import type { useTeamActions } from '../hooks/use-team-actions';
import type { TeamInvite } from '../interfaces/team.interface';

interface InviteListProps {
  invites: TeamInvite[];
  model: ReturnType<typeof useTeamActions>;
}

export function InviteList({ invites, model }: InviteListProps) {
  const { t } = useTranslation('adminTeam');
  return (
    <section aria-label={t('invites')} className="flex flex-col gap-3">
      <h2 className="text-t3 font-bold">{t('invites')}</h2>
      {invites.length === 0 ? <p className="text-muted">{t('noInvites')}</p> : null}
      {invites.map((invite) => (
        <div
          className="flex flex-wrap items-center justify-between gap-4 rounded-20 bg-sunken p-5"
          key={invite.id}
        >
          <div className="min-w-0">
            <strong className="break-words">{invite.email}</strong>
            <p className="text-sm">
              {t(invite.role)} · {t(`inviteStatus.${invite.status}`)}
            </p>
            <p
              className={
                invite.delivery === 'failed' ? 'text-sm text-erro-deep' : 'text-sm text-muted'
              }
            >
              {t(`delivery.${invite.delivery}`)}
            </p>
            <time className="text-sm text-muted" dateTime={invite.expiresAt}>
              {t('expires', { date: formatDateTime(invite.expiresAt) })}
            </time>
          </div>
          {invite.status === 'pending' || invite.status === 'expired' ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                disabled={model.pending}
                onClick={() => {
                  model.send({ kind: 'resend', invite });
                }}
              >
                {t('resend')}
              </Button>
              {invite.status === 'pending' ? (
                <Button
                  variant="secondary"
                  disabled={model.pending}
                  onClick={() => {
                    model.send({ kind: 'revoke_invite', invite });
                  }}
                >
                  {t('revokeInvite')}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ))}
    </section>
  );
}
