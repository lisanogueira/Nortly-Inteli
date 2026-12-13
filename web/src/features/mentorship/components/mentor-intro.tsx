import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';

const benefitKeys = ['recommend', 'answer', 'create'] as const;

export interface MentorIntroProps {
  connecting: boolean;
  onConnect: () => void;
}

export function MentorIntro({ connecting, onConnect }: MentorIntroProps) {
  const { t } = useTranslation('mentorship');
  return (
    <div className="flex flex-col items-stretch gap-6 lg:flex-row">
      <section className="relative flex flex-1 flex-col gap-3.5 overflow-hidden rounded-28 bg-violet p-10 text-ink">
        <svg
          viewBox="0 0 200 200"
          width="200"
          height="200"
          aria-hidden="true"
          className="absolute -top-[30px] -right-[30px]"
        >
          <circle cx="110" cy="90" r="80" className="fill-surface" opacity="0.45" />
        </svg>
        <span className="relative text-kick font-bold">{t('intro.kicker')}</span>
        <p className="relative text-lead">{t('intro.lead')}</p>
        <div className="relative mt-auto pt-3">
          <Button variant="white" loading={connecting} onClick={onConnect}>
            {t('intro.connect')}
          </Button>
        </div>
      </section>
      <Card className="flex-1 gap-3">
        <h2 className="text-t3 font-extrabold">{t('intro.whatTitle')}</h2>
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {benefitKeys.map((key) => (
            <li key={key} className="flex items-center gap-3 text-lead">
              <Icon name="check" size={22} strokeWidth={2.8} className="text-violet-deep" />
              {t(`intro.benefits.${key}`)}
            </li>
          ))}
        </ul>
        <p className="text-sm text-muted">{t('intro.note')}</p>
      </Card>
    </div>
  );
}
