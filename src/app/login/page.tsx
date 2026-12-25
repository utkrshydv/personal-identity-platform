import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';
import { LoginForm } from '@/features/auth/auth-forms';

const CALLBACK_ERROR_MESSAGES: Record<string, string> = {
  missing_auth_code: 'The verification link was missing a confirmation code.',
  invalid_or_expired_link:
    'This verification or reset link is invalid or has expired.',
  auth_callback_failed: 'Authentication could not be completed. Try again.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const initialError = params.error
    ? (CALLBACK_ERROR_MESSAGES[params.error] ?? 'Authentication failed.')
    : undefined;

  return (
    <AuthCard
      title="Sign in"
      description="Enter your email and password to access your dashboard."
      footer={
        <span>
          New to ReadMyThoughts?{' '}
          <Link
            href="/signup"
            className="text-accent font-medium hover:underline"
          >
            Create an account
          </Link>
        </span>
      }
    >
      <LoginForm initialError={initialError} />
    </AuthCard>
  );
}
