import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';
import type { MaterialPrice } from '../interfaces/stage.interface';

export interface ResourceRowProps {
  title: string;
  detail: string;
  url: string;
  price: MaterialPrice;
  affiliate: boolean;
}

export function ResourceRow({ title, detail, url, price, affiliate }: ResourceRowProps) {
  const { t } = useTranslation('trail');
  return (
    <a
      href={url}
      target="_blank"
      rel={affiliate ? 'noreferrer sponsored' : 'noreferrer'}
      aria-label={t('stageDetails.resources.open', { title })}
      className="flex min-h-[72px] items-center gap-3.5 border-t border-solid border-line text-ink no-underline first:border-t-0"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-lab font-bold">{title}</span>
        <span className="text-sm text-muted">{detail}</span>
      </span>
      <span className="flex gap-2">
        {price === 'free' ? (
          <Chip tone="teal">{t('stageDetails.resources.free')}</Chip>
        ) : (
          <Chip tone="neutral">{t('stageDetails.resources.paid')}</Chip>
        )}
        {affiliate ? <Chip tone="violet">{t('stageDetails.resources.partner')}</Chip> : null}
      </span>
    </a>
  );
}
