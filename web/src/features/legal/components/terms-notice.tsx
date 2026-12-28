import { Link } from '@tanstack/react-router';
import { Trans } from 'react-i18next';

const linkClass = 'font-semibold text-ink underline underline-offset-2';

export function TermsNotice() {
  return (
    <span className="text-sm text-muted">
      <Trans
        i18nKey="notice"
        ns="legal"
        components={{
          terms: <Link to="/termos" target="_blank" className={linkClass} />,
          privacy: <Link to="/termos" hash="privacidade" target="_blank" className={linkClass} />,
        }}
      />
    </span>
  );
}
