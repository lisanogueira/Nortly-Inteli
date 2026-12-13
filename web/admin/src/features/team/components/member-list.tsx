import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { formatDateTime } from '@/shared/lib/format';
import type { useTeamActions } from '../hooks/use-team-actions';
import type { TeamMember, TeamRole } from '../interfaces/team.interface';

const oppositeRole: Record<TeamRole, TeamRole> = { founder: 'reviewer', reviewer: 'founder' };

interface MemberListProps {
  members: TeamMember[];
  currentMemberId: string | null;
  model: ReturnType<typeof useTeamActions>;
}

export function MemberList({ members, currentMemberId, model }: MemberListProps) {
  const { t } = useTranslation('adminTeam');
  return (
    <section aria-label={t('members')} className="flex flex-col gap-3">
      <h2 className="text-t3 font-bold">{t('members')}</h2>
      {members.map((member) => {
        const manageable = member.status === 'active' && member.id !== currentMemberId;
        const otherRole = oppositeRole[member.role];
        return (
          <div
            className="flex flex-wrap items-center justify-between gap-4 rounded-20 bg-sunken p-5"
            key={member.id}
          >
            <div className="min-w-0">
              <strong className="break-words">{member.name}</strong>
              <p className="text-sm break-words text-muted">{member.email}</p>
              <p className="text-sm">
                {t(member.role)} · {t(`memberStatus.${member.status}`)} ·{' '}
                {t(member.mfaEnrolled ? 'mfa' : 'waiting')}
              </p>
              <p className="text-sm text-muted">
                {member.lastActiveAt
                  ? t('lastActive', { date: formatDateTime(member.lastActiveAt) })
                  : t('neverActive')}
              </p>
            </div>
            {manageable ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  disabled={model.pending}
                  onClick={() => {
                    model.open({ kind: 'role', member, role: otherRole });
                  }}
                >
                  {t(`makeRole.${otherRole}`)}
                </Button>
                {member.mfaEnrolled ? (
                  <Button
                    variant="secondary"
                    disabled={model.pending}
                    onClick={() => {
                      model.open({ kind: 'mfa_reset', member });
                    }}
                  >
                    {t('resetMfa')}
                  </Button>
                ) : null}
                <Button
                  variant="secondary"
                  disabled={model.pending}
                  onClick={() => {
                    model.open({ kind: 'revoke', member });
                  }}
                >
                  {t('revoke')}
                </Button>
              </div>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}
