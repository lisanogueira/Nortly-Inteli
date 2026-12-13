import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { cardVariants } from '@/shared/ui/card-variants';
import { Icon } from '@/shared/ui/icon';
import type { LiveRoomView } from '../hooks/use-community-rail';

export interface CommunityRailProps {
  liveRoom: LiveRoomView | null;
}

export function CommunityRail({ liveRoom }: CommunityRailProps) {
  const { t } = useTranslation('community');
  return (
    <aside
      aria-label={t('rail.howTitle')}
      className="flex w-full flex-none flex-col gap-5 xl:w-[360px]"
    >
      {liveRoom ? (
        <Card tone="violet" padding="lg" className="relative gap-2 overflow-hidden">
          <span
            aria-hidden="true"
            className="absolute -top-[30px] -right-[30px] size-[140px] rounded-full bg-surface/45"
          />
          <span className="relative text-kick font-bold">{t('rail.live')}</span>
          <h2 className="relative font-display text-[30px] leading-[34px] font-extrabold">
            {t('room.title', { name: liveRoom.name, time: liveRoom.time })}
          </h2>
          <span className="relative">{t('rail.liveBody', { count: liveRoom.participants })}</span>
          <Button
            variant="white"
            className="relative mt-3"
            loading={liveRoom.joining}
            onClick={liveRoom.join}
          >
            {t('rail.join')}
          </Button>
        </Card>
      ) : null}
      <Card className="gap-1.5">
        <h2 className="text-lab font-bold">{t('rail.howTitle')}</h2>
        <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted">
          <li>{t('rail.ruleRooms')}</li>
          <li>{t('rail.rulePosts')}</li>
          <li>{t('rail.ruleKind')}</li>
        </ul>
      </Card>
      <Link
        to="/perfil/mentoria"
        className={cardVariants({
          className: 'flex-row items-center gap-3.5 hover:bg-sunken',
        })}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-lab font-bold">{t('rail.mentorTitle')}</span>
          <span className="text-sm text-muted">{t('rail.mentorBody')}</span>
        </span>
        <Icon name="chevronRight" size={20} className="text-muted" />
      </Link>
    </aside>
  );
}
