import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';

export function BackToTools() {
  const { t } = useTranslation('aiTools');
  return (
    <Link to="/ia" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
      <Icon name="back" size={20} />
      {t('backToTools')}
    </Link>
  );
}
