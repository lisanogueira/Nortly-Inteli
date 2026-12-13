import { cva, type VariantProps } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex flex-none cursor-pointer items-center justify-center gap-2 rounded-20 border-0 px-7 text-btn font-extrabold text-ink no-underline transition-[transform,box-shadow,background-color] duration-[120ms] ease-out disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        primary:
          'min-h-14 bg-teal shadow-ledge-teal active:translate-y-[3px] active:shadow-ledge-teal-pressed disabled:bg-sunken disabled:text-muted disabled:shadow-none',
        secondary: 'min-h-14 bg-sunken hover:bg-line',
        white: 'min-h-14 bg-surface',
        ink: 'min-h-14 bg-ink text-surface',
        ghost: 'min-h-12 bg-transparent px-3 text-body font-bold text-ink-2 hover:bg-sunken',
        dangerSoft: 'min-h-14 bg-erro-tint text-erro-deep',
        danger: 'min-h-14 bg-erro-deep text-surface',
        disabled: 'min-h-14 bg-sunken text-muted',
      },
      size: {
        md: '',
        sm: 'min-h-11 rounded-16 px-[18px] text-btn-sm',
      },
      block: {
        true: 'w-full',
        false: '',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md', block: false },
  },
);

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;
