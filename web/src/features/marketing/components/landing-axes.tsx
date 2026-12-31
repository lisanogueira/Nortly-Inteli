import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { AxisArt, type AxisArtKind } from './axis-art';

const axes: { kind: AxisArtKind; fill: string; tilt: string }[] = [
  { kind: 'prova', fill: 'bg-teal', tilt: 'lg:-rotate-1' },
  { kind: 'perfil', fill: 'bg-violet', tilt: 'lg:translate-y-6' },
  { kind: 'projeto', fill: 'bg-brasa', tilt: 'lg:rotate-1' },
];

export function LandingAxes() {
  const { t } = useTranslation('marketing');
  return (
    <section id="como-funciona" className="bg-surface py-10 sm:py-24">
      <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
        <h2 className="m-0 max-w-[760px] font-display text-[30px] leading-[1.02] font-black tracking-[-0.025em] text-balance text-ink sm:text-[48px]">
          {t('axes.title')}
        </h2>
        <p className="mt-4 max-w-[600px] text-lead text-pretty text-ink-2">{t('axes.lead')}</p>
        <ol className="m-0 mt-7 grid list-none gap-4 p-0 sm:mt-12 sm:gap-6 lg:grid-cols-3">
          {axes.map((axis, index) => (
            <li
              key={axis.kind}
              className={cn(
                'flex flex-col gap-2 rounded-[28px] p-5 pop-ink sm:gap-4 sm:p-7',
                axis.fill,
                axis.tilt,
              )}
            >
              <div className="hidden items-start justify-between gap-4 sm:flex">
                <span className="rounded-full bg-surface px-3 py-1 text-chip font-bold text-ink outline-ink">
                  {t('axes.step', { index: index + 1 })}
                </span>
                <AxisArt kind={axis.kind} className="-mt-2 h-auto w-[96px]" />
              </div>
              <div className="flex items-center justify-between gap-3">
                <h3 className="m-0 font-display text-t2 font-black tracking-[-0.02em] text-ink sm:text-t1">
                  {t(`axes.${axis.kind}.name`)}
                </h3>
                <AxisArt kind={axis.kind} className="h-auto w-14 sm:hidden" />
              </div>
              <p className="m-0 hidden text-t4 font-bold text-ink sm:block">
                {t(`axes.${axis.kind}.what`)}
              </p>
              <p className="m-0 text-body text-ink">{t(`axes.${axis.kind}.here`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
