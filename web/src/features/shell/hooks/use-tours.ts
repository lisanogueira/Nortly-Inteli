import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TourLabels, TourStep } from '@/shared/ui/tour';
import { resolveTarget } from '@/shared/ui/tour-geometry';
import { useToast } from '@/shared/ui/toast-context';
import {
  isTourScreen,
  tourScreenFor,
  tourSteps,
  type TourScreen,
  type TourStepKey,
} from '../navigation/tour-steps';

const seenKey = 'nortly-tours-seen';
const pollMs = 150;
const maxWaitMs = 6000;
const settleMs = 400;
const blockingOverlay = '[data-sticker-reveal], [data-sticker-reveal-pending]';

function readSeen(): TourScreen[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(seenKey) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isTourScreen) : [];
  } catch {
    return [];
  }
}

function markSeen(screen: TourScreen) {
  try {
    const seen = new Set(readSeen());
    seen.add(screen);
    localStorage.setItem(seenKey, JSON.stringify([...seen]));
  } catch {
    return;
  }
}

export function resetTours() {
  try {
    localStorage.removeItem(seenKey);
  } catch {
    return;
  }
}

function availableSteps(screen: TourScreen): TourStepKey[] {
  return tourSteps[screen]
    .filter((definition) => resolveTarget(definition.target))
    .map((definition) => definition.key);
}

interface ActiveTour {
  screen: TourScreen;
  keys: TourStepKey[];
  step: number;
}

export function useTours(pathname: string) {
  const { t } = useTranslation('shell');
  const toast = useToast();
  const screen = tourScreenFor(pathname);
  const [active, setActive] = useState<ActiveTour | null>(null);

  useEffect(() => {
    if (!screen || readSeen().includes(screen)) return;
    const firstTarget = tourSteps[screen][0]?.target;
    if (!firstTarget) return;
    let startedAt = Date.now();
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    const poll = setInterval(() => {
      if (document.querySelector(blockingOverlay)) {
        startedAt = Date.now();
        return;
      }
      const ready = resolveTarget(firstTarget);
      if (!ready && Date.now() - startedAt < maxWaitMs) return;
      clearInterval(poll);
      if (!ready) return;
      settleTimer = setTimeout(() => {
        const keys = availableSteps(screen);
        if (keys.length > 0) {
          markSeen(screen);
          setActive({ screen, keys, step: 0 });
        }
      }, settleMs);
    }, pollMs);
    return () => {
      clearInterval(poll);
      clearTimeout(settleTimer);
    };
  }, [screen]);

  const end = () => {
    if (active) markSeen(active.screen);
    setActive(null);
  };

  const visible = active !== null && active.screen === screen;
  const steps: TourStep[] = visible
    ? active.keys.flatMap((key) => {
        const definition = tourSteps[active.screen].find((item) => item.key === key);
        if (!definition) return [];
        return [
          {
            target: definition.target,
            title: t(`tours.steps.${key}.title`),
            body: t(`tours.steps.${key}.body`),
            ...(definition.placement ? { placement: definition.placement } : {}),
          },
        ];
      })
    : [];

  const labels: TourLabels = {
    next: t('tours.next'),
    back: t('tours.back'),
    finish: t('tours.finish'),
    skip: t('tours.skip'),
    count: (current, total) => t('tours.count', { current, total }),
  };

  return {
    open: visible,
    step: active?.step ?? 0,
    steps,
    labels,
    canStart: screen !== null,
    start: () => {
      if (!screen) return;
      const keys = availableSteps(screen);
      if (keys.length > 0) setActive({ screen, keys, step: 0 });
    },
    setStep: (step: number) => {
      setActive((current) => (current ? { ...current, step } : current));
    },
    close: end,
    finish: () => {
      const wasTrail = active?.screen === 'trail';
      end();
      if (wasTrail) toast.success(t('tours.allSet'));
    },
  };
}

export type ToursController = ReturnType<typeof useTours>;
