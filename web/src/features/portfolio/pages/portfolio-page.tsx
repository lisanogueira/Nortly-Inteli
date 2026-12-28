import { useTranslation } from 'react-i18next';
import { AppPage } from '@/features/shell';
import { Button } from '@/shared/ui/button';
import { Callout } from '@/shared/ui/callout';
import { Card } from '@/shared/ui/card';
import { Icon } from '@/shared/ui/icon';
import { ActivityCard } from '../components/activity-card';
import { maxActivities } from '../domain/activity';
import { usePortfolio } from '../hooks/use-portfolio';

export function PortfolioPage() {
  const { t } = useTranslation('portfolio');
  const portfolio = usePortfolio();
  return (
    <AppPage kicker={t('kicker')} title={t('title')} lead={t('lead')}>
      <Card padding="lg" className="gap-3">
        <h2 className="m-0 text-t3 font-extrabold">{t('guide.title')}</h2>
        <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-body text-ink-2">
          {t('guide.items', { returnObjects: true }).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <span className="text-sm font-bold">
          {t('guide.count', { ready: portfolio.ready, max: maxActivities })}
        </span>
      </Card>
      {portfolio.activities.map((activity, index) => (
        <ActivityCard
          key={activity.id}
          index={index}
          activity={activity}
          onChange={(field, value) => {
            portfolio.update(activity.id, field, value);
          }}
          onRemove={() => {
            portfolio.remove(activity.id);
          }}
        />
      ))}
      {portfolio.canAdd ? (
        <div>
          <Button onClick={portfolio.add}>
            <Icon name="plus" size={20} />
            {t(portfolio.activities.length === 0 ? 'addFirst' : 'add')}
          </Button>
        </div>
      ) : (
        <p className="m-0 text-sm text-ink-2">{t('full')}</p>
      )}
      <Callout icon="info" tone="neutral">
        {t('storage')}
      </Callout>
    </AppPage>
  );
}
