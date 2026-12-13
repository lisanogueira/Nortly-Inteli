import { useTranslation } from 'react-i18next';

export function FailureAlert({ failureKey }: { failureKey: string | null }) {
  const { t } = useTranslation('adminSettings');
  if (!failureKey) return null;
  return (
    <p role="alert" className="rounded-20 bg-erro-tint p-4 text-erro-deep">
      {t(`failures.${failureKey}`)}
    </p>
  );
}
