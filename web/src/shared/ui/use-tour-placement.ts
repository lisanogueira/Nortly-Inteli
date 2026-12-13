import { useEffect, useLayoutEffect, useState } from 'react';
import { bringIntoView, resolveTarget, type TourViewport } from './tour-geometry';

const remeasureMs = 350;

function readViewport(): TourViewport {
  return { w: window.innerWidth, h: window.innerHeight };
}

export function useTourPlacement(open: boolean, target: string | undefined, index: number) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [viewport, setViewport] = useState<TourViewport>(readViewport);

  useLayoutEffect(() => {
    if (!open || target === undefined) return;
    const element = resolveTarget(target);
    if (element) bringIntoView(element);
    const measure = () => {
      const current = resolveTarget(target);
      setRect(current ? current.getBoundingClientRect() : null);
      setViewport(readViewport());
    };
    measure();
    const timer = setTimeout(measure, remeasureMs);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, index, target]);

  return { rect, viewport };
}

export interface TourKeyHandlers {
  onClose: () => void;
  onNext: () => void;
  onBack: () => void;
}

export function useTourKeys(open: boolean, handlers: TourKeyHandlers) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handlers.onClose();
      else if (event.key === 'ArrowRight') handlers.onNext();
      else if (event.key === 'ArrowLeft') handlers.onBack();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  });
}
