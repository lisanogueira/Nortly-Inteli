import { cn } from '@/shared/lib/cn';
import { buttonVariants, type ButtonVariantProps } from '@/shared/ui/button-variants';
import { Icon } from '@/shared/ui/icon';
import type { IconName } from '@/shared/ui/icon-registry';

export interface FilePickerButtonProps {
  label: string;
  onSelect: (file: File | null) => void;
  variant?: ButtonVariantProps['variant'];
  size?: ButtonVariantProps['size'];
  icon?: IconName;
  className?: string;
}

export function FilePickerButton({
  label,
  onSelect,
  variant = 'secondary',
  size = 'md',
  icon,
  className,
}: FilePickerButtonProps) {
  return (
    <label
      className={cn(
        buttonVariants({ variant, size }),
        'focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-focus',
        className,
      )}
    >
      {icon ? <Icon name={icon} size={18} /> : null}
      {label}
      <input
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        onChange={(event) => {
          onSelect(event.currentTarget.files?.item(0) ?? null);
          event.currentTarget.value = '';
        }}
      />
    </label>
  );
}
