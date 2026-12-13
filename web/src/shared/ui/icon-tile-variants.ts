import { cva } from 'class-variance-authority';

export const iconTileVariants = cva('flex flex-none items-center justify-center', {
  variants: {
    tone: {
      teal: 'bg-teal text-ink',
      tealTint: 'bg-teal-tint text-teal-deep',
      brasa: 'bg-brasa text-ink',
      brasaTint: 'bg-brasa-tint text-brasa-deep',
      violet: 'bg-violet text-ink',
      violetTint: 'bg-violet-tint text-violet-deep',
      azul: 'bg-azul text-ink',
      azulTint: 'bg-azul-tint text-azul-deep',
      rosaTint: 'bg-rosa-tint text-rosa-deep',
      erroTint: 'bg-erro-tint text-erro-deep',
      sunken: 'bg-sunken text-ink',
      white: 'bg-surface text-ink',
    },
    size: {
      sm: 'size-10 rounded-14',
      md: 'size-12 rounded-16',
      lg: 'size-16 rounded-20',
    },
  },
  defaultVariants: { tone: 'sunken', size: 'md' },
});
