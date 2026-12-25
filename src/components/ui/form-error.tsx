import { cn } from '@/lib/utils';

interface FormErrorProps {
  message?: string | null;
  className?: string;
}

export function FormError({ message, className }: FormErrorProps) {
  if (!message) {
    return null;
  }

  return (
    <p
      role="alert"
      className={cn(
        'border-danger/30 bg-danger/5 text-danger rounded-[var(--radius-control)] border px-3 py-2 text-sm',
        className
      )}
    >
      {message}
    </p>
  );
}
