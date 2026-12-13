import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export interface DialogProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  onClose: () => void;
  className?: string;
}

function openAsModal(element: HTMLDialogElement | null) {
  if (element && !element.open) element.showModal();
}

export function Dialog({ open, title, description, children, onClose, className }: DialogProps) {
  if (!open) return null;
  return (
    <dialog
      ref={openAsModal}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={cn(
        'm-auto w-[min(520px,calc(100vw-32px))] animate-sheet rounded-32 border-0 bg-surface p-0 text-ink shadow-sheet backdrop:animate-fade backdrop:bg-scrim',
        className,
      )}
    >
      <div className="flex flex-col gap-4 p-8">
        <h2 className="text-t2 font-extrabold">{title}</h2>
        {description ? <div className="text-lead text-ink-2">{description}</div> : null}
        {children}
      </div>
    </dialog>
  );
}
