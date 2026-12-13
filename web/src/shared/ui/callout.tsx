import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Icon } from './icon';
import type { IconName } from './icon-registry';

const toneClass = {
  violet: 'bg-violet-tint text-ink [&_svg]:text-violet-deep',
  teal: 'bg-teal-tint text-ink [&_svg]:text-teal-deep',
  azul: 'bg-azul-tint text-ink [&_svg]:text-azul-deep',
  brasa: 'bg-brasa-tint text-ink [&_svg]:text-brasa-deep',
  erro: 'bg-erro-tint text-ink [&_svg]:text-erro-deep',
  neutral: 'bg-sunken text-ink-2 [&_svg]:text-ink-2',
} as const;

export interface CalloutProps {
  icon: IconName;
  tone?: keyof typeof toneClass;
  children: ReactNode;
  className?: string;
}

export function Callout({ icon, tone = 'violet', children, className }: CalloutProps) {
  return (
    <div
      className={cn(
        'box-border flex flex-none flex-row items-start gap-3 rounded-20 px-5 py-4 text-sm',
        toneClass[tone],
        className,
      )}
    >
      <Icon name={icon} size={20} />
      <span className="flex-1">{children}</span>
    </div>
  );
}
