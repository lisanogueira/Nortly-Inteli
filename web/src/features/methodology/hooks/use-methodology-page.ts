import { useState } from 'react';
import { markMethodologySeen } from '@/features/shell';
import { axes, type Axis } from '../domain/methodology-data';

export interface MethodologyPageModel {
  axes: Axis[];
  index: number;
  current: Axis;
  isFirst: boolean;
  isLast: boolean;
  goTo: (index: number) => void;
  next: () => void;
  previous: () => void;
}

export function useMethodologyPage(): MethodologyPageModel {
  const [index, setIndex] = useState(0);
  const lastIndex = axes.length - 1;
  const current = axes[index] ?? axes[0];
  if (!current) throw new Error('Methodology needs at least one axis');
  const goTo = (target: number) => {
    const clamped = Math.max(0, Math.min(lastIndex, target));
    if (clamped === lastIndex) markMethodologySeen();
    setIndex(clamped);
  };
  return {
    axes,
    index,
    current,
    isFirst: index === 0,
    isLast: index === lastIndex,
    goTo,
    next: () => {
      goTo(index + 1);
    },
    previous: () => {
      goTo(index - 1);
    },
  };
}
