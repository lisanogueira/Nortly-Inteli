import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { FilePickerButton } from './file-picker-button';

export interface FileErrorPanelProps {
  onChooseFile: (file: File | null) => void;
  onPasteText: () => void;
  onClose: () => void;
}

export function FileErrorPanel({ onChooseFile, onPasteText, onClose }: FileErrorPanelProps) {
  const { t } = useTranslation('aiTools');
  return (
    <Card role="alert" className="max-w-[820px] gap-4">
      <Chip tone="erro" className="self-start">
        {t('resume.fileError.badge')}
      </Chip>
      <h2 className="text-t2 font-extrabold">{t('resume.fileError.title')}</h2>
      <p className="text-lead text-ink-2">{t('resume.fileError.body')}</p>
      <div className="flex flex-wrap gap-3">
        <FilePickerButton
          label={t('resume.fileError.chooseFile')}
          variant="primary"
          onSelect={onChooseFile}
        />
        <Button variant="secondary" onClick={onPasteText}>
          {t('resume.fileError.pasteText')}
        </Button>
        <Button variant="ghost" onClick={onClose}>
          {t('resume.fileError.close')}
        </Button>
      </div>
    </Card>
  );
}
