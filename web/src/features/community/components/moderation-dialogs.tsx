import type { BlockTarget, ReportReason, ReportTarget } from '../interfaces/moderation.interface';
import { BlockDialog } from './block-dialog';
import { ReportDialog } from './report-dialog';

export interface ModerationDialogsProps {
  report: {
    target: ReportTarget | null;
    reason: ReportReason | undefined;
    error: string | undefined;
    sending: boolean;
    select: (reason: ReportReason) => void;
    submit: () => void;
    close: () => void;
  };
  block: {
    target: BlockTarget | null;
    sending: boolean;
    confirm: () => void;
    close: () => void;
  };
}

export function ModerationDialogs({ report, block }: ModerationDialogsProps) {
  return (
    <>
      <ReportDialog
        target={report.target}
        reason={report.reason}
        error={report.error}
        sending={report.sending}
        onSelect={report.select}
        onSubmit={report.submit}
        onClose={report.close}
      />
      <BlockDialog
        target={block.target}
        sending={block.sending}
        onConfirm={block.confirm}
        onClose={block.close}
      />
    </>
  );
}
