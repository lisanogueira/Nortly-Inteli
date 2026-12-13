import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { LogoMark } from '@/shared/ui/logo';

export interface StickerCardBackProps {
  className?: string;
}

export function StickerCardBack({ className }: StickerCardBackProps) {
  const { t } = useTranslation('album');
  return (
    <div
      aria-hidden="true"
      className={cn(
        'box-border flex aspect-[63/88] w-full flex-col rounded-28 bg-night p-3 shadow-sheet',
        className,
      )}
    >
      <div className="relative flex flex-1 flex-col items-center justify-center gap-4 overflow-hidden rounded-20 border-2 border-solid border-teal-ledge">
        <i className="absolute -top-1/5 -left-1/4 block aspect-square w-4/5 rounded-full bg-teal opacity-20" />
        <i className="absolute -right-1/4 -bottom-1/5 block aspect-square w-3/4 rounded-full bg-violet opacity-20" />
        <span className="relative flex size-28 items-center justify-center rounded-full bg-white">
          <LogoMark height={64} />
        </span>
        <span className="relative font-display text-t4 font-extrabold tracking-[0.3em] text-teal">
          {t('card.backLabel')}
        </span>
      </div>
    </div>
  );
}
