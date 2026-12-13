import type { ReactNode } from 'react';
import { Avatar } from '@/shared/ui/avatar';

const tones = ['brasa', 'teal', 'azul'] as const;

function toneFor(id: string, isMentor: boolean) {
  if (isMentor) return 'violet';
  const sum = Array.from(id).reduce((total, char) => total + char.charCodeAt(0), 0);
  return tones[sum % tones.length] ?? 'teal';
}

export interface PersonHeaderProps {
  id: string;
  name: string;
  isMentor: boolean;
  avatarUrl: string | null;
  badge: ReactNode;
}

export function PersonHeader({ id, name, isMentor, avatarUrl, badge }: PersonHeaderProps) {
  return (
    <div className="flex items-center gap-5">
      <Avatar
        name={name}
        src={avatarUrl}
        tone={toneFor(id, isMentor)}
        className="size-[92px] rounded-32 text-[44px]"
      />
      <div className="flex min-w-0 flex-col items-start gap-2">
        <h2 className="font-display text-[40px] leading-11 font-extrabold">{name}</h2>
        {badge}
      </div>
    </div>
  );
}
