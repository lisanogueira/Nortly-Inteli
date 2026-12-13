import { useTranslation } from 'react-i18next';
import type { Participant } from '../interfaces/room.interface';
import { AuthorAvatar } from './author-avatar';

export interface ParticipantListProps {
  participants: Participant[];
  showMinutes?: boolean;
}

export function ParticipantList({ participants, showMinutes = true }: ParticipantListProps) {
  const { t } = useTranslation('community');
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {participants.map((person) => {
        const name = person.isMe ? t('you') : person.name;
        return (
          <li
            key={person.id}
            className="flex min-h-[60px] items-center gap-3.5 border-t border-solid border-line first:border-t-0"
          >
            <AuthorAvatar
              id={person.id}
              name={name}
              isMentor={person.isMentor}
              isMe={person.isMe}
              avatarUrl={person.avatarUrl}
              tone="brasa"
            />
            <span className="flex-1 text-lab font-bold">
              {person.isMentor ? t('room.mentorName', { name }) : name}
            </span>
            {showMinutes ? (
              <span className="font-mono text-mono text-muted">
                {t('room.minutes', { count: person.minutes })}
              </span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
