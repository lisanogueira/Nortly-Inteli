import { Avatar } from '@/shared/ui/avatar';

type AvatarTone = 'teal' | 'violet' | 'brasa' | 'azul';

const memberTones: AvatarTone[] = ['brasa', 'teal', 'azul'];

function memberTone(id: string): AvatarTone {
  const sum = Array.from(id).reduce((total, char) => total + char.charCodeAt(0), 0);
  return memberTones[sum % memberTones.length] ?? 'teal';
}

export interface AuthorAvatarProps {
  id: string;
  name: string;
  isMentor: boolean;
  isMe: boolean;
  avatarUrl: string | null;
  tone?: AvatarTone;
}

export function AuthorAvatar({ id, name, isMentor, isMe, avatarUrl, tone }: AuthorAvatarProps) {
  const resolved = isMe ? 'teal' : isMentor ? 'violet' : (tone ?? memberTone(id));
  return <Avatar name={name} src={avatarUrl} tone={resolved} />;
}
