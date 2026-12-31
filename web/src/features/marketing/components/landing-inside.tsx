import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/ui/icon';

const blockSizes = [8, 6, 6, 4];
const timeline = [
  { key: 'inscricao', fill: 'bg-surface' },
  { key: 'prova', fill: 'bg-teal' },
  { key: 'perfil', fill: 'bg-violet' },
  { key: 'projeto', fill: 'bg-brasa' },
] as const;

function SimuladoMock() {
  return (
    <div aria-hidden="true" className="mt-auto hidden flex-wrap gap-2.5 sm:flex">
      {blockSizes.map((size, block) => (
        <div key={block} className="flex gap-1.5 rounded-16 bg-surface p-2 outline-ink">
          {Array.from({ length: size }, (_, index) => (
            <span
              key={index}
              className={
                index === 0 && block === 0
                  ? 'size-6 rounded-[7px] bg-brasa'
                  : index < size - 1
                    ? 'size-6 rounded-[7px] bg-teal'
                    : 'size-6 rounded-[7px] bg-sunken'
              }
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function WritingMock() {
  const { t } = useTranslation('marketing');
  return (
    <div
      aria-hidden="true"
      className="hidden flex-col gap-2 rounded-20 bg-surface p-4 outline-ink sm:flex"
    >
      <span className="h-2.5 w-full rounded-full bg-sunken" />
      <span className="h-2.5 w-11/12 rounded-full bg-sunken" />
      <span className="h-2.5 w-4/5 rounded-full bg-violet-tint" />
      <div className="mt-2 flex items-center gap-3">
        <span className="h-3 flex-1 overflow-hidden rounded-full bg-sunken">
          <span className="block h-full w-[85%] rounded-full bg-violet" />
        </span>
        <span className="text-chip font-bold text-ink">{t('inside.writing.counter')}</span>
      </div>
    </div>
  );
}

function BadgeRow() {
  const { t } = useTranslation('marketing');
  return (
    <div aria-hidden="true" className="hidden flex-wrap gap-2 sm:flex">
      <span className="flex -rotate-3 items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-chip font-bold outline-ink">
        <Icon name="flame" size={16} />
        {t('inside.rewards.streak')}
      </span>
      <span className="flex rotate-2 items-center gap-1.5 rounded-full bg-ouro px-3 py-1.5 text-chip font-bold outline-ink">
        <Icon name="bolt" size={16} />
        {t('inside.rewards.xp')}
      </span>
      <span className="flex -rotate-1 items-center gap-1.5 rounded-full bg-teal px-3 py-1.5 text-chip font-bold outline-ink">
        <Icon name="album" size={16} />
        {t('inside.rewards.sticker')}
      </span>
    </div>
  );
}

export function LandingInside() {
  const { t } = useTranslation('marketing');
  return (
    <section id="recursos" className="py-10 sm:py-24">
      <div className="mx-auto w-full max-w-[1180px] px-5 sm:px-8">
        <h2 className="m-0 font-display text-[30px] leading-[1.02] font-black tracking-[-0.025em] text-ink sm:text-[48px]">
          {t('inside.title')}
        </h2>
        <div className="mt-6 grid gap-4 sm:mt-10 sm:gap-6 lg:grid-cols-6">
          <article className="flex flex-col gap-2 rounded-[28px] bg-ouro p-5 pop-ink sm:gap-4 sm:p-8 lg:col-span-4">
            <h3 className="m-0 font-display text-t2 font-black tracking-[-0.02em] sm:text-t1">
              {t('inside.simulado.title')}
            </h3>
            <p className="m-0 max-w-[520px] text-body text-ink">{t('inside.simulado.text')}</p>
            <SimuladoMock />
          </article>
          <article className="flex flex-col gap-2 rounded-[28px] bg-violet-tint p-5 pop-ink sm:gap-4 sm:p-8 lg:col-span-2">
            <h3 className="m-0 font-display text-t2 font-black tracking-[-0.02em]">
              {t('inside.writing.title')}
            </h3>
            <p className="m-0 text-body text-ink">{t('inside.writing.text')}</p>
            <WritingMock />
          </article>
          <article className="flex flex-col gap-2 rounded-[28px] bg-rosa-tint p-5 pop-ink sm:gap-4 sm:p-8 lg:col-span-3">
            <h3 className="m-0 font-display text-t2 font-black tracking-[-0.02em]">
              {t('inside.rewards.title')}
            </h3>
            <p className="m-0 text-body text-ink">{t('inside.rewards.text')}</p>
            <BadgeRow />
          </article>
          <article className="flex flex-col gap-2 rounded-[28px] bg-azul-tint p-5 pop-ink sm:gap-4 sm:p-8 lg:col-span-3">
            <h3 className="m-0 font-display text-t2 font-black tracking-[-0.02em]">
              {t('inside.docs.title')}
            </h3>
            <p className="m-0 text-body text-ink">{t('inside.docs.text')}</p>
            <ol
              aria-hidden="true"
              className="m-0 mt-auto hidden list-none flex-wrap items-center gap-2 p-0 sm:flex"
            >
              {timeline.map((step) => (
                <li
                  key={step.key}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${step.fill} outline-ink`}
                >
                  {t(`inside.docs.steps.${step.key}`)}
                </li>
              ))}
            </ol>
          </article>
        </div>
      </div>
    </section>
  );
}
