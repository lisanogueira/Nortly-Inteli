import { useTranslation } from 'react-i18next';
import { BlockPersonDialog } from '../components/block-person-dialog';
import { LeaveRoomDialog } from '../components/leave-room-dialog';
import { ModerationDialogs } from '../components/moderation-dialogs';
import { RoomCompleted } from '../components/room-completed';
import { RoomPeopleCard } from '../components/room-people-card';
import { RoomTimerCard } from '../components/room-timer-card';
import type { RoomActions } from '../hooks/use-room-actions';
import { useRoomSession } from '../hooks/use-room-session';
import type { RoomDetail, RoomSession } from '../interfaces/room.interface';

export interface RoomSessionViewProps {
  room: RoomDetail;
  session: RoomSession;
  fetchedAt: number;
  actions: RoomActions;
}

export function RoomSessionView({ room, session, fetchedAt, actions }: RoomSessionViewProps) {
  const { t } = useTranslation('community');
  const view = useRoomSession(room, session, fetchedAt);
  if (view.completed) {
    return (
      <RoomCompleted
        minutes={view.myMinutes}
        others={view.others.length}
        missing={view.missingMinutes}
        streakCounted={view.streakCounted}
        streakDays={view.streakDays}
        leaving={actions.leaving}
        onBack={actions.leave}
      />
    );
  }
  return (
    <>
      <div className="flex flex-col items-stretch gap-6 xl:flex-row">
        <RoomTimerCard
          title={t('room.title', { name: room.name, time: room.time })}
          remainingSeconds={view.remainingSeconds}
          focusPercent={view.focusPercent}
          streakMinutes={room.streakMinutes}
          streakCounted={view.streakCounted}
          focusMinutes={room.focusMinutes}
        />
        <RoomPeopleCard
          participants={view.participants}
          onReport={view.reportRoom}
          onBlock={view.openPick}
          onLeave={view.openLeave}
        />
      </div>
      <LeaveRoomDialog
        open={view.leaveOpen}
        studied={view.myMinutes}
        missing={view.missingMinutes}
        streakCounted={view.streakCounted}
        leaving={actions.leaving}
        onStay={view.closeLeave}
        onLeave={actions.leave}
      />
      <BlockPersonDialog
        open={view.pickOpen}
        people={view.others}
        onPick={view.pickPerson}
        onClose={view.closePick}
      />
      <ModerationDialogs report={view.moderation.report} block={view.moderation.block} />
    </>
  );
}
