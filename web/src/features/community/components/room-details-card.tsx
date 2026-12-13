import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { ListRow } from '@/shared/ui/list-row';
import { useCareerNames } from '../hooks/use-career-names';
import type { RoomDetail } from '../interfaces/room.interface';

export interface RoomDetailsCardProps {
  room: RoomDetail;
}

export function RoomDetailsCard({ room }: RoomDetailsCardProps) {
  const { t } = useTranslation('community');
  const { nameOf } = useCareerNames();
  const live = room.status === 'live' || room.status === 'full';
  return (
    <Card className="gap-0 py-3">
      <h2 className="px-1 py-3 text-t2 font-extrabold">
        {t('room.title', { name: room.name, time: room.time })}
      </h2>
      <ListRow
        icon="timer"
        title={t('room.when', { day: t(`rooms.days.${room.day}`), time: room.time })}
        description={t('room.careerLine', { career: nameOf(room.careerId) })}
      />
      <ListRow
        icon="user"
        title={
          room.isCreator ? t('room.createdByYou') : t('room.createdBy', { name: room.creatorName })
        }
        description={
          live
            ? t('rooms.studying', { count: room.participants.length })
            : t('rooms.going', { count: room.interested.length })
        }
      />
      <ListRow
        icon="users"
        title={t('room.focusInfo', { minutes: room.focusMinutes })}
        description={t('rooms.capacity', { capacity: room.capacity })}
      />
    </Card>
  );
}
