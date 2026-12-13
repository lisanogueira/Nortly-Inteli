import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';

const phases = [
  {
    id: 'fundamentos',
    items: [
      { key: 'roadmap.phases.fundamentos.items.banco', available: true },
      { key: 'roadmap.phases.fundamentos.items.assuntos', available: true },
      { key: 'roadmap.phases.fundamentos.items.simulador', available: true },
      { key: 'roadmap.phases.fundamentos.items.relatorio', available: true },
    ],
  },
  {
    id: 'integral',
    items: [
      { key: 'roadmap.phases.integral.items.writing', available: true },
      { key: 'roadmap.phases.integral.items.documentos', available: true },
      { key: 'roadmap.phases.integral.items.portfolio', available: false },
      { key: 'roadmap.phases.integral.items.project', available: false },
    ],
  },
  {
    id: 'inteligencia',
    items: [
      { key: 'roadmap.phases.inteligencia.items.tutor', available: false },
      { key: 'roadmap.phases.inteligencia.items.recomendacoes', available: false },
      { key: 'roadmap.phases.inteligencia.items.analytics', available: false },
    ],
  },
  {
    id: 'escala',
    items: [
      { key: 'roadmap.phases.escala.items.comunidade', available: true },
      { key: 'roadmap.phases.escala.items.mentores', available: true },
      { key: 'roadmap.phases.escala.items.relatorios', available: false },
      { key: 'roadmap.phases.escala.items.processos', available: false },
    ],
  },
] as const;

export function LandingRoadmap() {
  const { t } = useTranslation('marketing');
  return (
    <section id="roadmap" className="py-16 sm:py-24">
      <div className="mx-auto w-full max-w-[1120px] px-5 sm:px-8">
        <div className="mx-auto flex max-w-[640px] flex-col items-center gap-3 text-center">
          <span className="text-kick font-bold text-teal-deep">{t('roadmap.kicker')}</span>
          <h2 className="font-display text-t2 font-extrabold text-ink sm:text-t1">
            {t('roadmap.title')}
          </h2>
          <p className="text-lead text-pretty text-ink-2">{t('roadmap.lead')}</p>
        </div>
        <div className="mt-10 grid gap-5 sm:mt-14 sm:grid-cols-2">
          {phases.map((phase) => (
            <article
              key={phase.id}
              className="flex flex-col gap-4 rounded-28 bg-surface p-6 shadow-ring-line sm:p-7"
            >
              <h3 className="text-t4 font-extrabold text-ink">
                {t(`roadmap.phases.${phase.id}.title`)}
              </h3>
              <p className="text-body text-ink-2">{t(`roadmap.phases.${phase.id}.text`)}</p>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {phase.items.map((item) => (
                  <li key={item.key} className="flex items-center justify-between gap-3">
                    <span className="text-body text-ink">{t(item.key)}</span>
                    <Chip tone={item.available ? 'teal' : 'neutral'}>
                      {t(item.available ? 'roadmap.available' : 'roadmap.soon')}
                    </Chip>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
