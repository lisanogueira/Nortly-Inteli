import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/ui/icon';

const ready = ['questoes', 'simulado', 'redacao', 'dinamica', 'documentos', 'comunidade'] as const;
const next = ['portfolio', 'tutor', 'recomendacoes', 'relatorios'] as const;

export function LandingRoadmap() {
  const { t } = useTranslation('marketing');
  return (
    <section id="roadmap" className="hidden bg-surface py-16 sm:block sm:py-24">
      <div className="mx-auto grid w-full max-w-[1180px] gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div>
          <h2 className="m-0 font-display text-[34px] leading-[1.02] font-black tracking-[-0.025em] text-balance text-ink sm:text-[48px]">
            {t('roadmap.title')}
          </h2>
          <p className="mt-4 max-w-[420px] text-lead text-pretty text-ink-2">{t('roadmap.lead')}</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-[28px] bg-teal-tint p-6 outline-ink">
            <h3 className="m-0 text-t4 font-extrabold text-ink">{t('roadmap.readyTitle')}</h3>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {ready.map((key) => (
                <li key={key} className="flex items-center gap-2.5 text-body text-ink">
                  <span className="flex size-6 flex-none items-center justify-center rounded-full bg-teal outline-ink">
                    <Icon name="check" size={14} />
                  </span>
                  {t(`roadmap.ready.${key}`)}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-3 rounded-[28px] bg-bg p-6 outline-ink">
            <h3 className="m-0 text-t4 font-extrabold text-ink">{t('roadmap.nextTitle')}</h3>
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {next.map((key) => (
                <li key={key} className="flex items-center gap-2.5 text-body text-ink-2">
                  <span className="size-6 flex-none rounded-full border-[2.5px] border-dashed border-ink-2" />
                  {t(`roadmap.next.${key}`)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
