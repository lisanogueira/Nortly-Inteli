import { useTranslation } from 'react-i18next';
import { ProgressBar } from '@/shared/ui/progress-bar';

export interface AlbumProgressCardProps {
  unlocked: number;
  total: number;
}

export function AlbumProgressCard({ unlocked, total }: AlbumProgressCardProps) {
  const { t } = useTranslation('album');
  const percent = total === 0 ? 0 : (unlocked / total) * 100;
  return (
    <section
      aria-label={t('progress.label')}
      className="relative box-border flex flex-none items-center overflow-hidden rounded-28 bg-violet px-5 py-5 text-ink md:px-9 md:py-[30px]"
    >
      <div className="relative flex w-full max-w-[420px] flex-col gap-2.5">
        <span className="font-display text-t2 font-extrabold">
          {t('progress.count', { unlocked, total })}
        </span>
        <ProgressBar value={percent} tone="ink" track="tint" label={t('progress.label')} />
        <p className="m-0 hidden text-lead md:block">{t('progress.note')}</p>
      </div>
      <svg
        viewBox="0 0 300 160"
        width="300"
        height="160"
        aria-hidden="true"
        className="absolute top-3 right-10 hidden md:block"
      >
        <circle cx="200" cy="70" r="56" className="fill-teal" />
        <rect
          x="60"
          y="30"
          width="90"
          height="90"
          rx="30"
          className="fill-surface"
          opacity="0.7"
          transform="rotate(-12 105 75)"
        />
        <path d="M130 160a50 50 0 0 1 100 0z" className="fill-brasa" />
      </svg>
    </section>
  );
}
