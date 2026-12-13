import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/ui/icon';
import type { IconName } from '@/shared/ui/icon-registry';

const items: {
  id: 'trilhas' | 'simulado' | 'redacao' | 'documentos' | 'comunidade' | 'ranking';
  icon: IconName;
  tint: string;
  ink: string;
}[] = [
  { id: 'trilhas', icon: 'trail', tint: 'bg-teal-tint', ink: 'text-teal-deep' },
  { id: 'simulado', icon: 'timer', tint: 'bg-brasa-tint', ink: 'text-brasa-deep' },
  { id: 'redacao', icon: 'edit', tint: 'bg-violet-tint', ink: 'text-violet-deep' },
  { id: 'documentos', icon: 'calendar', tint: 'bg-azul-tint', ink: 'text-azul-deep' },
  { id: 'comunidade', icon: 'chat', tint: 'bg-rosa-tint', ink: 'text-rosa-deep' },
  { id: 'ranking', icon: 'trophy', tint: 'bg-ouro-tint', ink: 'text-ouro-deep' },
];

export function LandingFeatures() {
  const { t } = useTranslation('marketing');
  return (
    <section id="recursos" className="py-16 sm:py-24">
      <div className="mx-auto w-full max-w-[1120px] px-5 sm:px-8">
        <div className="mx-auto flex max-w-[640px] flex-col items-center gap-3 text-center">
          <span className="text-kick font-bold text-teal-deep">{t('features.kicker')}</span>
          <h2 className="font-display text-t2 font-extrabold text-ink sm:text-t1">
            {t('features.title')}
          </h2>
          <p className="text-lead text-pretty text-ink-2">{t('features.lead')}</p>
        </div>
        <div className="mt-10 grid gap-5 sm:mt-14 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col gap-4 rounded-28 bg-surface p-6 shadow-ring-line sm:p-7"
            >
              <span
                className={`flex size-12 items-center justify-center rounded-16 ${item.tint} ${item.ink}`}
              >
                <Icon name={item.icon} size={24} />
              </span>
              <h3 className="text-t4 font-extrabold text-ink">
                {t(`features.items.${item.id}.title`)}
              </h3>
              <p className="text-body text-ink-2">{t(`features.items.${item.id}.text`)}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
