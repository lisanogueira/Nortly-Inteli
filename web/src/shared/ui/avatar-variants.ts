import { cva } from 'class-variance-authority';

export const avatarVariants = cva(
  'flex flex-none items-center justify-center font-display font-extrabold text-ink',
  {
    variants: {
      size: {
        sm: 'size-10 rounded-14 text-[17px]',
        md: 'size-12 rounded-16 text-[20px]',
        lg: 'size-[72px] rounded-24 text-[30px]',
        xl: 'size-24 rounded-30 text-[40px]',
      },
      tone: {
        teal: 'bg-teal',
        neutral: 'bg-sunken',
        violet: 'bg-violet',
        brasa: 'bg-brasa',
        azul: 'bg-azul',
        rosa: 'bg-rosa',
      },
    },
    defaultVariants: { size: 'md', tone: 'teal' },
  },
);
