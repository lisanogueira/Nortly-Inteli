import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/ui/icon';

const questions: ('gratis' | 'zero' | 'xp' | 'celular' | 'mentor')[] = [
  'gratis',
  'zero',
  'xp',
  'celular',
  'mentor',
];

export function LandingFaq() {
  const { t } = useTranslation('marketing');
  return (
    <section id="perguntas" className="bg-surface py-16 sm:py-24">
      <div className="mx-auto w-full max-w-[760px] px-5 sm:px-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="text-kick font-bold text-teal-deep">{t('faq.kicker')}</span>
          <h2 className="font-display text-t2 font-extrabold text-ink sm:text-t1">
            {t('faq.title')}
          </h2>
        </div>
        <div className="mt-8 flex flex-col gap-3 sm:mt-12">
          {questions.map((id) => (
            <details key={id} className="group rounded-22 bg-bg px-5 py-4 open:bg-sunken sm:px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-t4 font-bold text-ink">
                {t(`faq.items.${id}.q`)}
                <Icon
                  name="chevronRight"
                  size={20}
                  className="text-muted transition-transform group-open:rotate-90"
                />
              </summary>
              <p className="mt-3 text-body text-ink-2">{t(`faq.items.${id}.a`)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
