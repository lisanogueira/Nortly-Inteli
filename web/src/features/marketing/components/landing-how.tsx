import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/ui/icon';
import type { IconName } from '@/shared/ui/icon-registry';

const steps: { id: 'trilha' | 'missao' | 'evolua'; icon: IconName }[] = [
  { id: 'trilha', icon: 'trail' },
  { id: 'missao', icon: 'check' },
  { id: 'evolua', icon: 'trophy' },
];

export function LandingHow() {
  const { t } = useTranslation('marketing');
  return (
    <section id="como-funciona" className="bg-surface py-16 sm:py-24">
      <div className="mx-auto w-full max-w-[1120px] px-5 sm:px-8">
        <div className="mx-auto flex max-w-[640px] flex-col items-center gap-3 text-center">
          <span className="text-kick font-bold text-teal-deep">{t('how.kicker')}</span>
          <h2 className="font-display text-t2 font-extrabold text-ink sm:text-t1">
            {t('how.title')}
          </h2>
          <p className="text-lead text-pretty text-ink-2">{t('how.lead')}</p>
        </div>
        <ol className="mt-10 grid gap-5 sm:mt-14 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.id} className="flex flex-col gap-4 rounded-28 bg-bg p-6 sm:p-7">
              <div className="flex items-center justify-between">
                <span className="flex size-12 items-center justify-center rounded-16 bg-teal-tint text-teal-deep">
                  <Icon name={step.icon} size={24} />
                </span>
                <span className="font-display text-t2 font-extrabold text-line">{index + 1}</span>
              </div>
              <h3 className="text-t4 font-extrabold text-ink">{t(`how.steps.${step.id}.title`)}</h3>
              <p className="text-body text-ink-2">{t(`how.steps.${step.id}.text`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
