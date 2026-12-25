import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';
import { ResetPasswordForm } from '@/features/auth/auth-forms';
import { getAuthenticatedUser } from '@/lib/auth/session';

export default async function ResetPasswordPage() {
  let hasSession = false;
  try {
    const user = await getAuthenticatedUser();
    hasSession = Boolean(user);
  } catch {
    hasSession = false;
  }

  return (
    <AuthCard
      title="Choose a new password"
      description="Set a new password for your ReadMyThoughts account."
      footer={
        <Link href="/login" className="text-accent font-medium hover:underline">
          Back to sign in
        </Link>
      }
    >
      {hasSession ? (
        <ResetPasswordForm />
      ) : (
        <p className="text-text-secondary text-sm">
          Open the password reset link from your email to continue, or{' '}
          <Link
            href="/forgot-password"
            className="text-accent font-medium hover:underline"
          >
            request a new link
          </Link>
          .
        </p>
      )}
    </AuthCard>
  );
}
