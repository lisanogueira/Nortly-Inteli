import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatNumber } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Icon } from '@/shared/ui/icon';
import type { PdfDropHandlers } from '../hooks/use-pdf-drop';
import { FilePickerButton } from './file-picker-button';

export interface PdfDropZoneProps {
  file: File | null;
  error: string | undefined;
  active: boolean;
  handlers: PdfDropHandlers;
  onSelect: (file: File | null) => void;
}

const bytesPerKb = 1024;
const bytesPerMb = bytesPerKb * 1024;

function useFileSize(): (bytes: number) => string {
  const { t } = useTranslation('aiTools');
  return (bytes) =>
    bytes < bytesPerMb
      ? t('resume.form.sizeKb', { size: formatNumber(Math.max(1, Math.round(bytes / bytesPerKb))) })
      : t('resume.form.sizeMb', {
          size: formatNumber(Math.round((bytes / bytesPerMb) * 10) / 10),
        });
}

export function PdfDropZone({ file, error, active, handlers, onSelect }: PdfDropZoneProps) {
  const { t } = useTranslation('aiTools');
  const sizeOf = useFileSize();
  const label = file
    ? t('resume.form.fileName', { name: file.name, size: sizeOf(file.size) })
    : active
      ? t('resume.form.dropActive')
      : t('resume.form.noFile');
  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          'box-border flex flex-col items-center gap-2.5 rounded-24 border-[3px] border-dashed p-9 text-center transition-colors',
          active ? 'border-teal-deep bg-teal-tint' : 'bg-sunken',
          error ? 'border-erro-deep' : !active && 'border-control',
        )}
        {...handlers}
      >
        <Icon name="document" size={44} className="text-azul-deep" />
        <span className="max-w-full text-lab font-bold break-words">{label}</span>
        <span className="text-sm text-muted">{t('resume.form.dropHint')}</span>
        <FilePickerButton
          label={file ? t('resume.form.change') : t('resume.form.choose')}
          onSelect={onSelect}
        />
        {file ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onSelect(null);
            }}
          >
            {t('resume.form.remove')}
          </Button>
        ) : null}
      </div>
      {error ? (
        <span role="alert" className="flex items-center gap-1.5 text-sm text-erro-deep">
          <Icon name="info" size={16} />
          {error}
        </span>
      ) : null}
    </div>
  );
}
