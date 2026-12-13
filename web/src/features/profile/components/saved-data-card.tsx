import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { listRowClass } from '@/shared/ui/list-row';
import type { SavedResultKind, SavedResults } from '../interfaces/account.interface';

const kinds: SavedResultKind[] = ['resume', 'interview'];

export interface SavedDataCardProps {
  saved: SavedResults;
  pendingKind: SavedResultKind | null;
  onClear: (kind: SavedResultKind) => void;
}

export function SavedDataCard({ saved, pendingKind, onClear }: SavedDataCardProps) {
  const { t } = useTranslation('profile');
  return (
    <Card padding="none" className="gap-0 px-7 py-3">
      <h2 className="pt-3.5 pb-0.5 text-t3 font-extrabold">{t('privacy.saved.title')}</h2>
      <p className="pb-1.5 text-sm text-muted">{t('privacy.saved.intro')}</p>
      {kinds.map((kind) => (
        <div key={kind} className={listRowClass}>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-lab font-bold">{t(`privacy.saved.${kind}.title`)}</span>
            <span className="text-sm text-muted">
              {t(`privacy.saved.${kind}.body`, { count: saved[kind] })}
            </span>
          </span>
          {saved[kind] > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              loading={pendingKind === kind}
              aria-label={t('privacy.saved.clearLabel', { item: t(`privacy.saved.${kind}.title`) })}
              onClick={() => {
                onClear(kind);
              }}
            >
              {t('privacy.saved.clear')}
            </Button>
          ) : null}
        </div>
      ))}
    </Card>
  );
}
