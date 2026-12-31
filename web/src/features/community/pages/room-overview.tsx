import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Callout } from '@/shared/ui/callout';
import { Card } from '@/shared/ui/card';
import { ParticipantList } from '../components/participant-list';
import { RoomDetailsCard } from '../components/room-details-card';
import type { RoomActions } from '../hooks/use-room-actions';
import type { RoomDetail } from '../interfaces/room.interface';

export interface RoomOverviewProps {
  room: RoomDetail;
  actions: RoomActions;
  onReport: () => void;
}

export function RoomOverview({ room, actions, onReport }: RoomOverviewProps) {
  const { t } = useTranslation('community');
  const live = room.status === 'live';
  const people = live
    ? room.participants
    : room.interested.map((person) => ({
        id: person.id,
        name: person.name,
        isMentor: false,
        isMe: person.name === '',
        minutes: 0,
        avatarUrl: null,
      }));
  return (
    <div className="flex flex-col items-start gap-6 xl:flex-row">
      <div className="flex min-w-0 flex-[1.3] flex-col gap-5 self-stretch">
        <RoomDetailsCard room={room} />
        <Callout icon="info">{t('rooms.noAudio')}</Callout>
        {live ? (
          <Card tone="violet" padding="lg" className="gap-2">
            <h2 className="font-display text-t2 font-extrabold">{t('room.joinTitle')}</h2>
            <span>{t('room.joinBody', { minutes: room.streakMinutes })}</span>
            <Button
              variant="white"
              className="mt-3 self-start"
              loading={actions.joining}
              onClick={actions.join}
            >
              {t('room.join')}
            </Button>
          </Card>
        ) : (
          <div className="flex flex-wrap gap-3">
            <Button
              loading={actions.reminding}
              aria-pressed={room.reminded}
              onClick={() => {
                actions.remind(room.time);
              }}
            >
              {room.reminded ? t('rooms.reminded') : t('room.remindAt', { time: room.time })}
            </Button>
            {room.isCreator ? (
              <Button variant="dangerSoft" loading={actions.cancelling} onClick={actions.cancel}>
                {t('room.cancelRoom')}
              </Button>
            ) : null}
          </div>
        )}
        <Button variant="ghost" size="sm" className="self-start" onClick={onReport}>
          {t('room.menuReport')}
        </Button>
      </div>
      <Card className="w-full min-w-0 flex-1 gap-1">
        <h2 className="mb-1.5 text-t2 font-extrabold">
          {live ? t('room.studyingNow') : t('room.whoGoes')}
        </h2>
        {people.length > 0 ? (
          <ParticipantList participants={people} showMinutes={live} />
        ) : (
          <p className="text-body text-muted">{t('room.nobodyYet')}</p>
        )}
      </Card>
    </div>
  );
}
