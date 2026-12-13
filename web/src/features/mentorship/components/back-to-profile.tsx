import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';

export function BackToProfile() {
  const { t } = useTranslation('mentorship');
  return (
    <Link to="/perfil" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
      <Icon name="back" size={20} />
      {t('backToProfile')}
    </Link>
  );
}
