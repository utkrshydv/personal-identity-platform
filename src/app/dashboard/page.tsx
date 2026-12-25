import { getDb } from '@/db';
import { LiveOverview } from '@/features/dashboard/live-overview';
import { getDashboardOverviewData } from '@/features/dashboard/overview-data';
import { requireOnboardedUser } from '@/lib/auth/session';

export default async function DashboardOverviewPage() {
  const { user } = await requireOnboardedUser();
  const data = await getDashboardOverviewData(getDb(), user.id);

  if (!data) {
    return null;
  }

  return <LiveOverview userId={user.id} {...data} />;
}
