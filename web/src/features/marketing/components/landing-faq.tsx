import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/ui/icon';

const questions = ['gratis', 'zero', 'xp', 'celular'] as const;

export function LandingFaq() {
  const { t } = useTranslation('marketing');
  return (
    <section id="perguntas" className="pt-2 pb-10 sm:py-24">
      <div className="mx-auto grid w-full max-w-[1180px] gap-6 px-5 sm:gap-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <h2 className="m-0 font-display text-[30px] leading-[1.02] font-black tracking-[-0.025em] text-balance text-ink sm:text-[48px]">
          {t('faq.title')}
        </h2>
        <div className="flex flex-col gap-3">
          {questions.map((id) => (
            <details
              key={id}
              className="group rounded-22 bg-surface px-5 py-4 outline-ink open:bg-ouro-tint sm:px-6"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-t4 font-bold text-ink">
                {t(`faq.items.${id}.q`)}
                <span className="flex size-8 flex-none items-center justify-center rounded-full bg-ink text-surface transition-transform group-open:rotate-45">
                  <Icon name="plus" size={18} />
                </span>
              </summary>
              <p className="mt-3 mb-0 text-body text-ink-2">{t(`faq.items.${id}.a`)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
