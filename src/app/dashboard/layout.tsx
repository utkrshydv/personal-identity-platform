import type { ReactNode } from 'react';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { requireOnboardedUser } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const { profile } = await requireOnboardedUser();

  return (
    <DashboardShell
      username={profile.username}
      displayName={profile.displayName}
    >
      {children}
    </DashboardShell>
  );
}
