import { Button } from '@/components/ui/button';
import { signOutAction } from '@/features/auth/actions';
import { SettingsResetPasswordButton } from '@/features/dashboard/settings-reset-button';
import { requireOnboardedUser } from '@/lib/auth/session';

export default async function DashboardSettingsPage() {
  const { user, profile } = await requireOnboardedUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-text font-serif text-2xl font-semibold">
          Account settings
        </h1>
        <p className="text-text-secondary mt-1 text-sm">
          Manage your authentication and session details.
        </p>
      </div>

      <section className="border-border bg-surface rounded-[var(--radius-card)] border p-6 shadow-[var(--shadow-subtle)]">
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="text-text-muted text-xs font-medium tracking-wide uppercase">
              Account email
            </dt>
            <dd className="text-text mt-1 font-medium">
              {user.email ?? 'Not available'}
            </dd>
          </div>
          <div>
            <dt className="text-text-muted text-xs font-medium tracking-wide uppercase">
              Claimed username
            </dt>
            <dd className="text-text mt-1 font-medium">@{profile.username}</dd>
          </div>
        </dl>

        <div className="border-border mt-6 flex flex-wrap items-center gap-3 border-t pt-6">
          <SettingsResetPasswordButton />
          <form action={signOutAction}>
            <Button type="submit" variant="secondary">
              Sign out
            </Button>
          </form>
        </div>
      </section>
    </div>
  );
}
