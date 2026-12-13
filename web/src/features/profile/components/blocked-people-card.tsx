import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { listRowClass } from '@/shared/ui/list-row';
import type { BlockedPerson } from '../interfaces/account.interface';

export interface BlockedPeopleCardProps {
  people: BlockedPerson[];
  pendingId: string | null;
  onUnblock: (person: BlockedPerson) => void;
}

export function BlockedPeopleCard({ people, pendingId, onUnblock }: BlockedPeopleCardProps) {
  const { t } = useTranslation('profile');
  return (
    <Card padding="none" className="gap-0 px-7 py-3">
      <h2 className="pt-3.5 pb-1.5 text-t3 font-extrabold">{t('privacy.blocked.title')}</h2>
      {people.length === 0 ? (
        <p className="pb-3 text-sm text-muted">{t('privacy.blocked.empty')}</p>
      ) : (
        people.map((person) => (
          <div key={person.id} className={listRowClass}>
            <span
              aria-hidden="true"
              className="flex size-12 flex-none items-center justify-center rounded-16 bg-teal font-display text-[20px] font-extrabold"
            >
              {person.name.charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1 text-lab font-bold">{person.name}</span>
            <Button
              variant="secondary"
              size="sm"
              loading={pendingId === person.id}
              aria-label={t('privacy.blocked.unblockLabel', { name: person.name })}
              onClick={() => {
                onUnblock(person);
              }}
            >
              {t('privacy.blocked.unblock')}
            </Button>
          </div>
        ))
      )}
    </Card>
  );
}
