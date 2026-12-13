import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';

export function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const { t } = useTranslation('adminAuth');
  return (
    <div className="flex flex-col gap-5">
      <Icon name="key" size={40} />
      <h2 className="text-t1 font-extrabold">{t('mfa.recoveryTitle')}</h2>
      <p className="text-lead text-ink-2">{t('mfa.recoveryLead')}</p>
      <ul className="m-0 grid list-none grid-cols-2 gap-2 rounded-16 bg-sunken p-4 font-mono text-sm">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <Button onClick={onDone}>{t('mfa.recoverySaved')}</Button>
    </div>
  );
}
