import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { useCareerNames } from '../hooks/use-career-names';
import type { Mentor } from '../interfaces/mentor.interface';
import { MentorBadge } from './mentor-badge';
import { PersonActions } from './person-actions';
import { PersonHeader } from './person-header';
import { ProfileLinks } from './profile-links';

export interface PublicProfileCardProps {
  mentor: Mentor;
  onBlock: () => void;
  onReport: () => void;
}

export function PublicProfileCard({ mentor, onBlock, onReport }: PublicProfileCardProps) {
  const { t } = useTranslation('community');
  const { nameOf } = useCareerNames();
  return (
    <Card className="w-full min-w-0 flex-[1.4] gap-4">
      <PersonHeader
        id={mentor.id}
        name={mentor.name}
        isMentor
        avatarUrl={mentor.avatarUrl}
        badge={<MentorBadge withIcon />}
      />
      <div className="flex flex-col">
        <span className="text-kick font-semibold text-muted">{t('person.today')}</span>
        <span className="text-[22px] leading-[30px] font-bold">{mentor.title}</span>
        <span className="text-sm text-muted">{t('person.titleNote')}</span>
      </div>
      <p className="text-lead text-ink-2">{mentor.bio}</p>
      <div className="flex flex-wrap gap-2.5">
        {mentor.careerId ? <Chip tone="teal">{nameOf(mentor.careerId)}</Chip> : null}
        {mentor.level === null ? null : (
          <Chip tone="brasa">{t('person.level', { count: mentor.level })}</Chip>
        )}
        {mentor.streakDays === null ? null : (
          <Chip tone="brasa">{t('person.streak', { count: mentor.streakDays })}</Chip>
        )}
      </div>
      <ProfileLinks links={mentor.links} note={t('person.linksNote')} />
      <PersonActions
        name={mentor.name.split(' ')[0] ?? mentor.name}
        onBlock={onBlock}
        onReport={onReport}
      />
    </Card>
  );
}
