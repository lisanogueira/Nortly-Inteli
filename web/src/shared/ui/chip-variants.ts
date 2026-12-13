import { cva } from 'class-variance-authority';

export const chipVariants = cva(
  'box-border inline-flex min-h-8 items-center gap-1.5 rounded-full px-3.5 text-chip font-bold whitespace-nowrap',
  {
    variants: {
      tone: {
        brasa: 'bg-brasa-tint text-brasa-deep',
        violet: 'bg-violet-tint text-violet-deep',
        teal: 'bg-teal-tint text-teal-deep',
        azul: 'bg-azul-tint text-azul-deep',
        rosa: 'bg-rosa-tint text-rosa-deep',
        erro: 'bg-erro-tint text-erro-deep',
        neutral: 'bg-sunken text-ink-2',
        white: 'bg-surface text-ink',
        ink: 'bg-ink text-surface',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);
