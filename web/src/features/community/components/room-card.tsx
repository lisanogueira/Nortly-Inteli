import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { cardVariants } from '@/shared/ui/card-variants';
import { Chip } from '@/shared/ui/chip';
import { IconTile } from '@/shared/ui/icon-tile';
import { useCareerNames } from '../hooks/use-career-names';
import type { RoomSummary } from '../interfaces/room.interface';

export interface RoomCardProps {
  room: RoomSummary;
  pending: boolean;
  onJoin: () => void;
  onRemind: () => void;
}

function RoomAction({ room, pending, onJoin, onRemind }: RoomCardProps) {
  const { t } = useTranslation('community');
  if (room.joined) {
    return (
      <>
        <Chip tone="teal" icon="check">
          {t('rooms.youAreHere')}
        </Chip>
        <Link
          to="/salas/$roomId"
          params={{ roomId: room.id }}
          className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'relative z-10')}
        >
          {t('rooms.back')}
        </Link>
      </>
    );
  }
  if (room.status === 'full') {
    return (
      <Button variant="disabled" size="sm" disabled>
        {t('rooms.full')}
      </Button>
    );
  }
  if (room.status === 'live') {
    return (
      <Button size="sm" loading={pending} className="relative z-10" onClick={onJoin}>
        {t('rooms.join')}
      </Button>
    );
  }
  return (
    <Button
      variant="secondary"
      size="sm"
      loading={pending}
      aria-pressed={room.reminded}
      className="relative z-10"
      onClick={onRemind}
    >
      {room.reminded ? t('rooms.reminded') : t('rooms.remind')}
    </Button>
  );
}

export function RoomCard(props: RoomCardProps) {
  const { t } = useTranslation('community');
  const { nameOf } = useCareerNames();
  const { room } = props;
  const status =
    room.status === 'full'
      ? t('rooms.fullBody', { capacity: room.capacity })
      : room.status === 'live'
        ? t('rooms.studying', { count: room.studyingCount })
        : t('rooms.going', { count: room.interestedCount });
  const meta = t('rooms.meta', {
    day: t(`rooms.days.${room.day}`),
    time: room.time,
    career: nameOf(room.careerId),
  });
  return (
    <article
      className={cardVariants({
        className:
          'relative flex-row flex-wrap items-center gap-x-[18px] gap-y-3 px-5 py-[22px] hover:bg-sunken sm:px-7',
      })}
    >
      <IconTile icon="users" />
      <div className="flex min-w-0 flex-[1_1_200px] flex-col">
        <h3 className="font-display text-[24px] leading-8 font-extrabold">
          <Link
            to="/salas/$roomId"
            params={{ roomId: room.id }}
            className="text-ink no-underline after:absolute after:inset-0 after:rounded-28 after:content-['']"
          >
            {room.name}
          </Link>
        </h3>
        <span className="text-sm text-muted">{t('rooms.metaStatus', { meta, status })}</span>
      </div>
      <RoomAction {...props} />
    </article>
  );
}
