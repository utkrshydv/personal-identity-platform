'use client';

import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

export default function ProfileError() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-16">
      <div className="border-border bg-surface rounded-[var(--radius-card)] border p-8 shadow-[var(--shadow-subtle)]">
        <h1 className="text-text font-serif text-2xl font-semibold">
          Something went wrong
        </h1>
        <p className="text-text-secondary mt-2 text-sm">
          We couldn&apos;t load this page right now. Please try again later.
        </p>
        <div className="mt-6">
          <Link href="/" className={buttonVariants({ variant: 'secondary' })}>
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
