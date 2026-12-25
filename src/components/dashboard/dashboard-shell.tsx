'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { signOutAction } from '@/features/auth/actions';
import { cn } from '@/lib/utils';

interface DashboardShellProps {
  username: string;
  displayName: string;
  children: ReactNode;
}

const NAV_ITEMS: ReadonlyArray<{
  label: string;
  href: string;
  enabled: boolean;
}> = [
  { label: 'Overview', href: '/dashboard', enabled: true },
  { label: 'Profile', href: '/dashboard/profile', enabled: true },
  { label: 'Social', href: '/dashboard/social', enabled: true },
  { label: 'Projects', href: '/dashboard/projects', enabled: true },
  { label: 'Thoughts', href: '/dashboard/posts', enabled: true },
  { label: 'Appearance', href: '/dashboard/appearance', enabled: true },
  { label: 'Settings', href: '/dashboard/settings', enabled: true },
];

export function DashboardShell({
  username,
  displayName,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();

  return (
    <div className="bg-background flex min-h-screen flex-col md:flex-row">
      <aside className="border-sidebar-border bg-sidebar text-sidebar-text flex w-full flex-col justify-between border-b px-5 py-6 md:w-64 md:shrink-0 md:border-r md:border-b-0">
        <div>
          <Link
            href="/dashboard"
            className="text-sidebar-muted hover:text-sidebar-text inline-block text-xs font-medium tracking-wide uppercase"
          >
            <span className="text-accent-on-dark" aria-hidden="true">
              {'// '}
            </span>
            readmythoughts.in
          </Link>

          <div className="border-sidebar-border mt-4 border-b pb-4">
            <p className="text-sidebar-text truncate text-sm font-semibold">
              {displayName}
            </p>
            <p className="text-sidebar-muted truncate text-xs">@{username}</p>
          </div>

          <nav aria-label="Dashboard navigation" className="mt-4 space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              if (!item.enabled) {
                return (
                  <span
                    key={item.href}
                    aria-disabled="true"
                    className="text-sidebar-muted/50 flex items-center justify-between rounded-[var(--radius-control)] px-3 py-2 text-sm"
                  >
                    <span>{item.label}</span>
                    <span className="text-[11px]">Soon</span>
                  </span>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'block rounded-[var(--radius-control)] px-3 py-2 text-sm font-medium transition-colors duration-150',
                    isActive
                      ? 'bg-sidebar-active text-sidebar-text'
                      : 'text-sidebar-muted hover:bg-sidebar-active/60 hover:text-sidebar-text'
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <form
          action={signOutAction}
          className="border-sidebar-border mt-6 border-t pt-4"
        >
          <button
            type="submit"
            className="text-sidebar-muted hover:bg-sidebar-active hover:text-sidebar-text w-full cursor-pointer rounded-[var(--radius-control)] px-3 py-2 text-left text-sm font-medium transition-colors duration-150"
          >
            Sign out
          </button>
        </form>
      </aside>

      <main className="flex-1 px-6 py-8 md:px-10 md:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
