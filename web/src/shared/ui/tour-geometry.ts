import type { CSSProperties } from 'react';

export type TourPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface TourViewport {
  w: number;
  h: number;
}

export interface TourHole {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface TourLayout {
  place: TourPlacement;
  pos: CSSProperties;
}

const gap = 16;
const edge = 16;
const popHeight = 230;

const fallbackOrder: Record<TourPlacement, TourPlacement[]> = {
  left: ['left', 'right', 'bottom', 'top'],
  right: ['right', 'left', 'bottom', 'top'],
  bottom: ['bottom', 'top', 'right', 'left'],
  top: ['top', 'bottom', 'right', 'left'],
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function resolveTarget(target: string): Element | null {
  const matches = [...document.querySelectorAll(target)];
  return (
    matches.find((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }) ?? null
  );
}

export function bringIntoView(element: Element) {
  const rect = element.getBoundingClientRect();
  if (rect.top < edge || rect.bottom > window.innerHeight - edge) {
    element.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}

export function holeFromRect(rect: DOMRect, padding: number): TourHole {
  return {
    top: rect.top - padding,
    left: rect.left - padding,
    width: rect.width + padding * 2,
    height: rect.height + padding * 2,
  };
}

export function computeLayout(
  hole: TourHole | null,
  viewport: TourViewport,
  width: number,
  requested: TourPlacement | 'auto',
): TourLayout {
  if (!hole) {
    return {
      place: 'bottom',
      pos: { top: viewport.h / 2 - popHeight / 2, left: viewport.w / 2 - width / 2 },
    };
  }
  const room: Record<TourPlacement, boolean> = {
    right: viewport.w - (hole.left + hole.width) - gap - edge >= width,
    left: hole.left - gap - edge >= width,
    bottom: viewport.h - (hole.top + hole.height) - gap - edge >= popHeight,
    top: hole.top - gap - edge >= popHeight,
  };
  const wanted: TourPlacement =
    requested === 'auto' ? (hole.left < viewport.w * 0.25 ? 'right' : 'bottom') : requested;
  const place = fallbackOrder[wanted].find((candidate) => room[candidate]) ?? 'bottom';
  const sideTop = clamp(hole.top, edge, viewport.h - popHeight - edge);
  const flowLeft = clamp(hole.left, edge, viewport.w - width - edge);
  if (place === 'right')
    return { place, pos: { left: hole.left + hole.width + gap, top: sideTop } };
  if (place === 'left') {
    return { place, pos: { left: Math.max(edge, hole.left - gap - width), top: sideTop } };
  }
  if (place === 'bottom') {
    return {
      place,
      pos: {
        top: Math.min(hole.top + hole.height + gap, viewport.h - popHeight - edge),
        left: flowLeft,
      },
    };
  }
  return { place, pos: { bottom: viewport.h - hole.top + gap, left: flowLeft } };
}
