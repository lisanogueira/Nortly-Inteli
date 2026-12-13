import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/ui/icon';

export function PrivacyBlock() {
  const { t } = useTranslation('aiTools');
  const columns = [
    { title: t('hub.privacy.deletedTitle'), body: t('hub.privacy.deletedBody') },
    { title: t('hub.privacy.audioTitle'), body: t('hub.privacy.audioBody') },
    { title: t('hub.privacy.onlyYouTitle'), body: t('hub.privacy.onlyYouBody') },
  ];
  return (
    <section className="box-border flex flex-none flex-col gap-4 rounded-28 bg-azul p-8 text-ink">
      <h2 className="flex items-center gap-2 font-sans text-kick font-bold">
        <Icon name="shield" size={20} />
        {t('hub.privacy.title')}
      </h2>
      <div className="grid gap-8 md:grid-cols-3">
        {columns.map((column) => (
          <div key={column.title} className="flex flex-col gap-0.5">
            <span className="font-display text-[20px] leading-6 font-extrabold">
              {column.title}
            </span>
            <span className="text-btn-sm">{column.body}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
