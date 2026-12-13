import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { summaryKeys, useShellSummary } from '@/features/shell';
import { useToast } from '@/shared/ui/toast-context';
import type { Participant, RoomDetail, RoomSession } from '../interfaces/room.interface';
import { communityKeys } from '../services/community.queries';
import { roomsService } from '../services/rooms.service';
import { useModeration, type ModerationView } from './use-moderation';

const tickMs = 1000;
const retryMs = 30_000;
const minuteMs = 60_000;

export interface RoomSessionView {
  remainingSeconds: number;
  focusPercent: number;
  myMinutes: number;
  missingMinutes: number;
  streakCounted: boolean;
  streakDays: number | null;
  completed: boolean;
  participants: Participant[];
  others: Participant[];
  moderation: ModerationView;
  leaveOpen: boolean;
  pickOpen: boolean;
  openLeave: () => void;
  closeLeave: () => void;
  openPick: () => void;
  closePick: () => void;
  pickPerson: (person: Participant) => void;
  reportRoom: () => void;
}

export function useRoomSession(
  room: RoomDetail,
  session: RoomSession,
  fetchedAt: number,
): RoomSessionView {
  const { t } = useTranslation('community');
  const toast = useToast();
  const queryClient = useQueryClient();
  const [now, setNow] = useState(() => Date.now());
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [pickOpen, setPickOpen] = useState(false);
  const lastAttempt = useRef(0);
  const moderation = useModeration();
  const summary = useShellSummary();
  const joinedAt = new Date(session.joinedAt).getTime();
  const focusEndsAt = new Date(room.focusEndsAt).getTime();
  const streakMs = room.streakMinutes * minuteMs;

  const { mutate: countStreak } = useMutation({
    mutationFn: () => roomsService.studyMinutes(room.id),
    onSuccess: (result) => {
      if (result.streakCounted) toast.success(t('room.streakToast', { count: result.streakDays }));
      void queryClient.invalidateQueries({ queryKey: summaryKeys.all });
      void queryClient.invalidateQueries({ queryKey: communityKeys.room(room.id) });
    },
  });

  useEffect(() => {
    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      const due = !session.streakCounted && current - joinedAt >= streakMs;
      if (due && current - lastAttempt.current >= retryMs) {
        lastAttempt.current = current;
        countStreak();
      }
    }, tickMs);
    return () => {
      window.clearInterval(id);
    };
  }, [session.streakCounted, joinedAt, streakMs, countStreak]);

  const remainingSeconds = Math.max(0, Math.round((focusEndsAt - now) / 1000));
  const focusSeconds = room.focusMinutes * 60;
  const myMinutes = Math.max(0, Math.floor((now - joinedAt) / minuteMs));
  const drift = Math.max(0, Math.floor((now - fetchedAt) / minuteMs));
  const participants = room.participants.map((person) =>
    person.isMe
      ? { ...person, minutes: myMinutes }
      : { ...person, minutes: person.minutes + drift },
  );

  return {
    remainingSeconds,
    focusPercent: ((focusSeconds - remainingSeconds) / focusSeconds) * 100,
    myMinutes,
    missingMinutes: Math.max(0, room.streakMinutes - myMinutes),
    streakCounted: session.streakCounted,
    streakDays: summary.status === 'success' ? summary.summary.streak.current : null,
    completed: remainingSeconds === 0,
    participants,
    others: participants.filter((person) => !person.isMe),
    moderation,
    leaveOpen,
    pickOpen,
    openLeave: () => {
      setLeaveOpen(true);
    },
    closeLeave: () => {
      setLeaveOpen(false);
    },
    openPick: () => {
      setPickOpen(true);
    },
    closePick: () => {
      setPickOpen(false);
    },
    pickPerson: (person) => {
      setPickOpen(false);
      moderation.block.open({ id: person.id, name: person.name });
    },
    reportRoom: () => {
      moderation.report.open({ type: 'room', id: room.id });
    },
  };
}
