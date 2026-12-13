import { useState } from 'react';
import { reminderPresets, type ReminderPreset } from '../interfaces/onboarding.interface';
import type {
  PermissionNotice,
  ReminderChoice,
  ReminderController,
} from '../interfaces/onboarding-view.interface';

const defaultTime: ReminderPreset = '19:30';

function isPreset(value: string): value is ReminderPreset {
  return reminderPresets.some((preset) => preset === value);
}

async function askNotificationPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  try {
    const result = await Notification.requestPermission();
    return result === 'granted' ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

export interface ReminderOptions {
  savedTime: string | null;
  onTimeChange: (time: string) => void;
  onDone: (time: string | null) => void;
}

export function useReminder({
  savedTime,
  onTimeChange,
  onDone,
}: ReminderOptions): ReminderController {
  const initial = savedTime ?? defaultTime;
  const [choice, setChoice] = useState<ReminderChoice>(isPreset(initial) ? initial : 'custom');
  const [customTime, setCustomTime] = useState(isPreset(initial) ? '' : initial);
  const [notice, setNotice] = useState<PermissionNotice>('none');
  const time = choice === 'custom' ? customTime : choice;
  const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : null;

  return {
    presets: reminderPresets,
    choice,
    customTime,
    validTime,
    notice,
    choose: (next: ReminderChoice) => {
      setChoice(next);
      setNotice('none');
      if (next !== 'custom') onTimeChange(next);
    },
    changeCustomTime: (value: string) => {
      setCustomTime(value);
      setNotice('none');
      onTimeChange(value);
    },
    enable: async () => {
      if (!validTime) return;
      setNotice('asking');
      const permission = await askNotificationPermission();
      if (permission === 'granted') {
        setNotice('none');
        onDone(validTime);
        return;
      }
      setNotice(permission);
    },
    continueAnyway: () => {
      onDone(validTime);
    },
    skip: () => {
      onDone(null);
    },
  };
}
