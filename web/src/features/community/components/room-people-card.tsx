import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import type { Participant } from '../interfaces/room.interface';
import { ParticipantList } from './participant-list';

export interface RoomPeopleCardProps {
  participants: Participant[];
  onReport: () => void;
  onBlock: () => void;
  onLeave: () => void;
}

export function RoomPeopleCard({ participants, onReport, onBlock, onLeave }: RoomPeopleCardProps) {
  const { t } = useTranslation('community');
  return (
    <Card className="w-full min-w-0 flex-1 gap-1">
      <h2 className="mb-1.5 text-t2 font-extrabold">{t('room.studyingWith')}</h2>
      <ParticipantList participants={participants} />
      <div
        role="group"
        aria-label={t('room.moderation')}
        className="mt-3 flex flex-wrap items-center gap-1"
      >
        <Button variant="ghost" size="sm" onClick={onReport}>
          {t('room.menuReport')}
        </Button>
        <Button variant="ghost" size="sm" onClick={onBlock}>
          {t('room.menuBlock')}
        </Button>
      </div>
      <Button variant="dangerSoft" className="mt-auto" onClick={onLeave}>
        {t('room.menuLeave')}
      </Button>
    </Card>
  );
}
