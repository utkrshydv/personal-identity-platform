import Image from 'next/image';
import { cn } from '@/lib/utils';

interface AvatarPreviewProps {
  src?: string | null;
  displayName: string;
  size?: number;
  className?: string;
}

export function AvatarPreview({
  src,
  displayName,
  size = 80,
  className,
}: AvatarPreviewProps) {
  const initial = displayName.trim().charAt(0).toUpperCase() || '?';

  if (src) {
    return (
      <Image
        src={src}
        alt={`${displayName}'s avatar`}
        width={size}
        height={size}
        className={cn(
          'border-border shrink-0 rounded-[var(--radius-avatar)] border object-cover',
          className
        )}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div
      aria-label={`Default avatar for ${displayName}`}
      className={cn(
        'border-border bg-accent-soft text-accent flex shrink-0 items-center justify-center rounded-[var(--radius-avatar)] border font-serif text-2xl font-semibold',
        className
      )}
      style={{ width: size, height: size }}
    >
      {initial}
    </div>
  );
}
