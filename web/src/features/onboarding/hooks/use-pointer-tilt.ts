import { useState, type PointerEvent } from 'react';

export interface TiltOffset {
  x: number;
  y: number;
}

const resting: TiltOffset = { x: 0, y: 0 };

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function clamp(value: number): number {
  return Math.min(1, Math.max(-1, value));
}

export function usePointerTilt() {
  const [offset, setOffset] = useState(resting);
  return {
    offset,
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (prefersReducedMotion()) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      setOffset({
        x: clamp(((event.clientX - rect.left) / rect.width) * 2 - 1),
        y: clamp(((event.clientY - rect.top) / rect.height) * 2 - 1),
      });
    },
    onPointerLeave: () => {
      setOffset(resting);
    },
  };
}
