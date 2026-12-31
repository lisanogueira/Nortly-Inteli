import { cva, type VariantProps } from 'class-variance-authority';

export const cardVariants = cva(
  'box-border flex flex-none flex-col gap-3.5 rounded-28 text-ink no-underline',
  {
    variants: {
      tone: {
        default: 'bg-surface',
        sunken: 'bg-sunken',
        teal: 'bg-teal',
        tealTint: 'bg-teal-tint',
        brasa: 'bg-brasa',
        brasaTint: 'bg-brasa-tint',
        violet: 'bg-violet',
        violetTint: 'bg-violet-tint',
        azul: 'bg-azul',
        azulTint: 'bg-azul-tint',
        rosa: 'bg-rosa',
        erroTint: 'bg-erro-tint',
      },
      padding: {
        md: 'p-5 sm:p-7',
        sm: 'p-4 sm:p-5',
        lg: 'p-6 sm:p-8',
        none: '',
      },
    },
    defaultVariants: { tone: 'default', padding: 'md' },
  },
);

export type CardVariantProps = VariantProps<typeof cardVariants>;
