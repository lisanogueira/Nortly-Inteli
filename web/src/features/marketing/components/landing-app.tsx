import { useTranslation } from 'react-i18next';
import { InstallAppButton } from '@/features/install';

export function LandingApp() {
  const { t } = useTranslation('marketing');
  return (
    <section className="px-5 pt-10 sm:px-8 sm:pt-16">
      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-4 rounded-[28px] bg-ouro px-5 py-5 pop-ink sm:flex-row sm:items-center sm:gap-6 sm:rounded-[36px] sm:px-10 sm:py-8">
        <img
          src="/icons/icon-192.png"
          alt=""
          width={88}
          height={88}
          className="hidden size-[88px] flex-none rounded-24 outline-ink sm:block"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h2 className="m-0 font-display text-[24px] leading-[1.05] font-black tracking-[-0.02em] text-balance text-ink sm:text-[36px]">
            {t('app.title')}
          </h2>
          <p className="m-0 max-w-[620px] text-body text-ink">{t('app.lead')}</p>
        </div>
        <InstallAppButton variant="ink" />
      </div>
    </section>
  );
}
