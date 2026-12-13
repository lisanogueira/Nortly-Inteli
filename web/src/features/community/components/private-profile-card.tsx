import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { PersonActions } from './person-actions';
import { PersonHeader } from './person-header';

export interface PrivateProfileCardProps {
  id: string;
  name: string;
  onBlock: () => void;
  onReport: () => void;
}

export function PrivateProfileCard({ id, name, onBlock, onReport }: PrivateProfileCardProps) {
  const { t } = useTranslation('community');
  return (
    <Card className="max-w-[820px] gap-4">
      <PersonHeader
        id={id}
        name={name}
        isMentor={false}
        avatarUrl={null}
        badge={<Chip icon="lock">{t('person.private')}</Chip>}
      />
      <p className="text-lead text-ink-2">{t('person.privacy', { name })}</p>
      <PersonActions name={name} onBlock={onBlock} onReport={onReport} />
    </Card>
  );
}
