import { useTranslation } from 'react-i18next';
import { StickerCard, unlockedSticker } from '@/features/album';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { useCareerNames } from '../hooks/use-career-names';
import type { Person } from '../interfaces/person.interface';
import { PersonActions } from './person-actions';
import { PersonHeader } from './person-header';
import { ProfileLinks } from './profile-links';

export interface PersonProfileCardProps {
  person: Person;
  onBlock: () => void;
  onReport: () => void;
}

export function PersonProfileCard({ person, onBlock, onReport }: PersonProfileCardProps) {
  const { t } = useTranslation('community');
  const { nameOf } = useCareerNames();
  return (
    <Card className="max-w-[820px] min-w-0 gap-4">
      <PersonHeader
        id={person.id}
        name={person.name}
        isMentor={false}
        avatarUrl={person.avatarUrl}
        badge={null}
      />
      {person.title === null ? null : (
        <div className="flex flex-col">
          <span className="text-kick font-semibold text-muted">{t('person.today')}</span>
          <span className="text-[22px] leading-[30px] font-bold">{person.title}</span>
          <span className="text-sm text-muted">{t('person.titleSelf')}</span>
        </div>
      )}
      <div className="flex flex-wrap gap-2.5">
        {person.careerId ? <Chip tone="teal">{nameOf(person.careerId)}</Chip> : null}
        {person.level === null ? null : (
          <Chip tone="brasa">{t('person.level', { count: person.level })}</Chip>
        )}
        {person.streakDays === null ? null : (
          <Chip tone="brasa">{t('person.streak', { count: person.streakDays })}</Chip>
        )}
      </div>
      {person.stickers.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-kick font-semibold text-muted">{t('person.stickers')}</span>
          <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-4">
            {person.stickers.map((sticker) => (
              <li key={sticker.id}>
                <StickerCard sticker={unlockedSticker(sticker.id)} size="sm" />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <ProfileLinks links={person.links} note={t('person.linksNoteNeutral')} />
      <PersonActions
        name={person.name.split(' ')[0] ?? person.name}
        onBlock={onBlock}
        onReport={onReport}
      />
    </Card>
  );
}
