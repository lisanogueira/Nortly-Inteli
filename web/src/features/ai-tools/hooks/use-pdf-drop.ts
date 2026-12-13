import { useState, type DragEvent } from 'react';

export interface PdfDropHandlers {
  onDragOver: (event: DragEvent<HTMLElement>) => void;
  onDragLeave: () => void;
  onDrop: (event: DragEvent<HTMLElement>) => void;
}

export function usePdfDrop(onFile: (file: File) => void) {
  const [active, setActive] = useState(false);
  const handlers: PdfDropHandlers = {
    onDragOver: (event) => {
      event.preventDefault();
      setActive(true);
    },
    onDragLeave: () => {
      setActive(false);
    },
    onDrop: (event) => {
      event.preventDefault();
      setActive(false);
      const file = event.dataTransfer.files.item(0);
      if (file) onFile(file);
    },
  };
  return { active, handlers };
}
