import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Icon } from '@/shared/ui/icon';
import type { Participant } from '../interfaces/room.interface';
import { AuthorAvatar } from './author-avatar';

export interface BlockPersonDialogProps {
  open: boolean;
  people: Participant[];
  onPick: (person: Participant) => void;
  onClose: () => void;
}

export function BlockPersonDialog({ open, people, onPick, onClose }: BlockPersonDialogProps) {
  const { t } = useTranslation('community');
  return (
    <Dialog
      open={open}
      title={t('block.pickTitle')}
      description={t('block.pickBody')}
      onClose={onClose}
    >
      {people.length === 0 ? <p className="text-body text-muted">{t('block.pickEmpty')}</p> : null}
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {people.map((person) => (
          <li key={person.id}>
            <button
              type="button"
              onClick={() => {
                onPick(person);
              }}
              className="flex min-h-16 w-full cursor-pointer items-center gap-3.5 rounded-20 border-0 bg-sunken px-3 text-left text-ink hover:bg-erro-tint"
            >
              <AuthorAvatar
                id={person.id}
                name={person.name}
                isMentor={person.isMentor}
                isMe={false}
                avatarUrl={person.avatarUrl}
              />
              <span className="flex-1 text-lab font-bold">{person.name}</span>
              <Icon name="block" size={20} className="text-erro-deep" />
            </button>
          </li>
        ))}
      </ul>
      <Button variant="ghost" block onClick={onClose}>
        {t('block.cancel')}
      </Button>
    </Dialog>
  );
}
