import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';
import { SignupForm } from '@/features/auth/auth-forms';

export default function SignupPage() {
  return (
    <AuthCard
      title="Create your account"
      description="Sign up with your email and password to claim your personal page."
      footer={
        <span>
          Already have an account?{' '}
          <Link
            href="/login"
            className="text-accent font-medium hover:underline"
          >
            Sign in
          </Link>
        </span>
      }
    >
      <SignupForm />
    </AuthCard>
  );
}
