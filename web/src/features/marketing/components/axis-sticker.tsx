import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { AxisArt, type AxisArtKind } from './axis-art';

const fills: Record<AxisArtKind, string> = {
  prova: 'bg-teal',
  perfil: 'bg-violet',
  projeto: 'bg-brasa',
};

export interface AxisStickerProps {
  kind: AxisArtKind;
  className?: string;
}

export function AxisSticker({ kind, className }: AxisStickerProps) {
  const { t } = useTranslation('marketing');
  return (
    <div className={cn('rounded-[30px] bg-surface p-2 pop-ink', className)}>
      <div
        className={cn(
          'flex flex-col items-center gap-1 rounded-[22px] px-4 pt-3 pb-4 outline-ink',
          fills[kind],
        )}
      >
        <AxisArt kind={kind} className="h-auto w-[112px]" />
        <span className="font-display text-t2 font-black tracking-[-0.02em] text-ink">
          {t(`axes.${kind}.name`)}
        </span>
      </div>
    </div>
  );
}
