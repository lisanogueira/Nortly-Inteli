import { Icon } from '@/shared/ui/icon';

export interface FormErrorProps {
  message: string | undefined;
}

export function FormError({ message }: FormErrorProps) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 text-sm text-erro-deep">
      <Icon name="info" size={18} />
      {message}
    </p>
  );
}
