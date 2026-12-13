import { Link } from '@tanstack/react-router';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';

export interface BackLinkProps {
  label: string;
  to: 'posts' | 'rooms';
}

const className = buttonVariants({ variant: 'ghost', size: 'sm' });

export function BackLink({ label, to }: BackLinkProps) {
  const icon = <Icon name="back" size={20} />;
  if (to === 'rooms') {
    return (
      <Link to="/comunidade" search={{ aba: 'salas' }} className={className}>
        {icon}
        {label}
      </Link>
    );
  }
  return (
    <Link to="/comunidade" className={className}>
      {icon}
      {label}
    </Link>
  );
}
