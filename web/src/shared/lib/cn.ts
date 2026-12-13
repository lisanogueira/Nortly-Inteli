import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        'giant',
        'hero',
        'score',
        'page',
        't1',
        't2',
        't3',
        't4',
        'lead',
        'btn',
        'body',
        'lab',
        'btn-sm',
        'sm',
        'kick',
        'mono',
        'chip',
        'xs',
      ],
      font: ['display', 'sans', 'mono'],
      radius: [
        '5',
        '6',
        '7',
        '8',
        '10',
        '12',
        '14',
        '16',
        '18',
        '20',
        '22',
        '24',
        '26',
        '28',
        '30',
        '32',
        '36',
        'full',
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
