import { useState, type ReactNode } from 'react';
import { Icon } from './icon';
import { ToastContext, type ToastApi } from './toast-context';

interface ToastItem {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

const toastDurationMs = 3200;
let nextToastId = 1;

export interface ToastProviderProps {
  children: ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [items, setItems] = useState<ToastItem[]>([]);

  function push(message: string, tone: ToastItem['tone']) {
    const id = nextToastId++;
    setItems((current) => [...current, { id, message, tone }]);
    window.setTimeout(() => {
      setItems((current) => current.filter((item) => item.id !== id));
    }, toastDurationMs);
  }

  const api: ToastApi = {
    success: (message) => {
      push(message, 'success');
    },
    error: (message) => {
      push(message, 'error');
    },
  };

  return (
    <ToastContext value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4">
        {items.map((item) => (
          <div
            key={item.id}
            role="status"
            className="flex animate-toast items-center gap-3 rounded-20 bg-ink px-5 py-3.5 font-bold text-surface shadow-toast"
          >
            <Icon
              name={item.tone === 'success' ? 'check' : 'warning'}
              className={item.tone === 'success' ? 'text-teal' : 'text-erro'}
            />
            {item.message}
          </div>
        ))}
      </div>
    </ToastContext>
  );
}
