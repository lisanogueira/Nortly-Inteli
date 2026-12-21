import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import { AxisPanel } from '../components/axis-panel';
import { AxisStepper } from '../components/axis-stepper';
import { useMethodologyPage } from '../hooks/use-methodology-page';

export function MethodologyPage() {
  const { t } = useTranslation('methodology');
  const page = useMethodologyPage();
  const nextAxis = page.axes[page.index + 1];
  return (
    <AppPage kicker={t('kicker')} title={t('title')} lead={t('lead')}>
      <AxisStepper axes={page.axes} index={page.index} onSelect={page.goTo} />
      <AxisPanel axis={page.current} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {page.isFirst ? null : (
            <Button variant="ghost" onClick={page.previous}>
              <Icon name="back" size={18} />
              {t('previous')}
            </Button>
          )}
          <span className="text-sm text-muted">{t('disclaimer')}</span>
        </div>
        {page.isLast || !nextAxis ? (
          <Link to="/" className={buttonVariants({ variant: 'primary' })}>
            {t('finish')}
          </Link>
        ) : (
          <Button className="min-w-[220px]" onClick={page.next}>
            {t('next', { axis: t(`axes.${nextAxis.id}.name`) })}
          </Button>
        )}
      </div>
    </AppPage>
  );
}
