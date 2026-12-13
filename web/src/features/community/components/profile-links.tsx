import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';
import { Icon } from '@/shared/ui/icon';
import type { ProfileLink } from '../interfaces/mentor.interface';

export interface ProfileLinksProps {
  links: ProfileLink[];
  note: string;
}

export function ProfileLinks({ links, note }: ProfileLinksProps) {
  const { t } = useTranslation('community');
  if (links.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-kick font-semibold text-muted">{t('person.where')}</span>
      <ul className="m-0 flex list-none flex-wrap gap-2.5 p-0">
        {links.map((link) => (
          <li key={link.kind}>
            <Chip className="min-h-10 text-sm">
              <Icon name={link.kind === 'github' ? 'trail' : 'chat'} size={18} />
              <b>{t(`person.linkLabels.${link.kind}`)}</b> {link.handle}
            </Chip>
          </li>
        ))}
      </ul>
      <span className="text-sm text-muted">{note}</span>
    </div>
  );
}
