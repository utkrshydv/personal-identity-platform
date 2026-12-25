import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

export default function ProfileNotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16">
      <div className="border-border bg-surface rounded-[var(--radius-card)] border p-8 shadow-[var(--shadow-subtle)]">
        <p className="text-text-muted text-xs font-medium tracking-wide uppercase">
          404
        </p>
        <h1 className="text-text mt-3 font-serif text-2xl font-semibold">
          Profile not found
        </h1>
        <p className="text-text-secondary mt-2 text-sm">
          This page does not exist or has not been published yet.
        </p>
        <div className="mt-6">
          <Link href="/" className={buttonVariants({ variant: 'primary' })}>
            Go to ReadMyThoughts
          </Link>
        </div>
      </div>
    </main>
  );
}
