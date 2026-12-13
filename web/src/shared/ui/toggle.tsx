import { cn } from '@/shared/lib/cn';

export interface ToggleProps {
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

export function Toggle({ checked, label, disabled = false, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        onChange(!checked);
      }}
      className={cn(
        'relative box-border h-9 w-[60px] flex-none cursor-pointer rounded-18 border-0 p-0 transition-colors disabled:cursor-not-allowed disabled:opacity-60',
        checked ? 'bg-teal-deep' : 'bg-control',
      )}
    >
      <span
        className={cn(
          'absolute top-1 size-7 rounded-14 bg-surface transition-[left] duration-150',
          checked ? 'left-7' : 'left-1',
        )}
      />
    </button>
  );
}
