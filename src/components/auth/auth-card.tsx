import Link from 'next/link';
import type { ReactNode } from 'react';

interface AuthCardProps {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthCard({
  title,
  description,
  children,
  footer,
}: AuthCardProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-12">
      <div className="border-border bg-surface rounded-[var(--radius-card)] border p-8 shadow-[var(--shadow-subtle)]">
        <Link
          href="/"
          className="text-text-muted hover:text-text inline-block text-xs font-medium tracking-wide uppercase"
        >
          <span className="text-accent" aria-hidden="true">
            {'// '}
          </span>
          readmythoughts.in
        </Link>

        <h1 className="text-text mt-4 font-serif text-2xl font-semibold tracking-tight">
          {title}
        </h1>
        <p className="text-text-secondary mt-1.5 text-sm">{description}</p>

        <div className="mt-6">{children}</div>

        {footer ? (
          <div className="border-border text-text-secondary mt-6 border-t pt-4 text-sm">
            {footer}
          </div>
        ) : null}
      </div>
    </main>
  );
}
