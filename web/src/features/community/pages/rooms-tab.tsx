import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { StatePanel } from '@/shared/ui/state-panel';
import { CreateRoomDialog } from '../components/create-room-dialog';
import { FeedSkeleton } from '../components/feed-skeleton';
import { RoomCard } from '../components/room-card';
import { RoomFilters } from '../components/room-filters';
import { useRoomsTab, type RoomsTabState } from '../hooks/use-rooms-tab';

function RoomsBody({ state }: { state: RoomsTabState }) {
  const { t } = useTranslation('community');
  if (state.status === 'loading') return <FeedSkeleton rows={3} height="h-24" />;
  if (state.status === 'error') {
    return (
      <StatePanel
        icon="offline"
        tone="erroTint"
        title={t('errors.title')}
        description={t('errors.body')}
        actionLabel={t('errors.retry')}
        onAction={state.retry}
      />
    );
  }
  if (state.status === 'empty') {
    return (
      <StatePanel
        icon="calendar"
        tone="violetTint"
        title={t('rooms.emptyTitle')}
        description={t('rooms.emptyBody')}
      />
    );
  }
  return (
    <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
      {state.rooms.map((room) => (
        <li key={room.id}>
          <RoomCard
            room={room}
            pending={state.pendingRoomId === room.id}
            onJoin={() => {
              state.join(room);
            }}
            onRemind={() => {
              state.remind(room);
            }}
          />
        </li>
      ))}
    </ul>
  );
}

export function RoomsTab() {
  const { t } = useTranslation('community');
  const state = useRoomsTab();
  const { createRoom } = state;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <RoomFilters
          career={state.career}
          slot={state.slot}
          onCareer={state.setCareer}
          onSlot={state.setSlot}
        />
        <Button size="sm" className="ml-auto" onClick={createRoom.open}>
          {t('rooms.create')}
        </Button>
      </div>
      <div className="flex flex-col gap-3.5">
        <RoomsBody state={state} />
        <p className="px-1.5 text-sm text-muted">{t('rooms.noAudio')}</p>
      </div>
      <CreateRoomDialog
        open={createRoom.isOpen}
        step={createRoom.step}
        form={createRoom.form}
        values={createRoom.values}
        submitting={createRoom.submitting}
        onContinue={createRoom.next}
        onEdit={createRoom.edit}
        onSubmit={createRoom.submit}
        onClose={createRoom.close}
      />
    </>
  );
}
