import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Icon } from '@/shared/ui/icon';
import { useRegenerateRecoveryCodes } from '../hooks/use-regenerate-recovery-codes';
import { RecoveryCodes } from './recovery-codes';
import { StepUpDialog } from './step-up-dialog';

export function RegenerateRecoveryCodes() {
  const { t } = useTranslation('adminAuth');
  const model = useRegenerateRecoveryCodes();
  return (
    <>
      <Button
        variant="ghost"
        className="justify-start"
        loading={model.pending}
        onClick={model.start}
      >
        <Icon name="key" />
        {t('stepUp.regenerate')}
      </Button>
      <StepUpDialog model={model.stepUp} />
      <Dialog open={model.codes !== null} title={t('mfa.recoveryTitle')} onClose={model.close}>
        {model.codes && <RecoveryCodes codes={model.codes} onDone={model.close} />}
      </Dialog>
    </>
  );
}
