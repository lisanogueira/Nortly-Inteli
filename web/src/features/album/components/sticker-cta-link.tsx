import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { buttonVariants } from '@/shared/ui/button-variants';
import type { StickerCta } from './sticker-visuals';

export interface StickerCtaLinkProps {
  cta: StickerCta;
}

export function StickerCtaLink({ cta }: StickerCtaLinkProps) {
  const { t } = useTranslation('album');
  const className = buttonVariants({ block: true });
  switch (cta) {
    case 'community':
      return (
        <Link to="/comunidade" className={className}>
          {t('dialog.goCommunity')}
        </Link>
      );
    case 'rooms':
      return (
        <Link to="/comunidade" search={{ aba: 'salas' }} className={className}>
          {t('dialog.goRooms')}
        </Link>
      );
    case 'resume':
      return (
        <Link to="/redacao" className={className}>
          {t('dialog.goResume')}
        </Link>
      );
    case 'interview':
      return (
        <Link to="/" className={className}>
          {t('dialog.goInterview')}
        </Link>
      );
    case 'simulado':
      return (
        <Link to="/simulado" className={className}>
          {t('dialog.goSimulado')}
        </Link>
      );
    case 'trail':
      return (
        <Link to="/" className={className}>
          {t('dialog.goTrail')}
        </Link>
      );
  }
}
