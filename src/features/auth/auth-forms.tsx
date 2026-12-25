'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { FormError } from '@/components/ui/form-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  forgotPasswordAction,
  loginAction,
  resetPasswordAction,
  signupAction,
  type AuthActionState,
} from './actions';

const INITIAL_STATE: AuthActionState = { status: 'idle' };

function SuccessBanner({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p
      role="status"
      className="border-accent/30 bg-accent-soft text-accent rounded-[var(--radius-control)] border px-3 py-2 text-sm"
    >
      {message}
    </p>
  );
}

export function SignupForm() {
  const [state, action, pending] = useActionState(signupAction, INITIAL_STATE);

  return (
    <form action={action} className="space-y-4">
      {state.status === 'error' ? <FormError message={state.message} /> : null}
      {state.status === 'success' ? (
        <SuccessBanner message={state.message} />
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="signup-email">Email</Label>
        <Input
          id="signup-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="signup-password">Password</Label>
        <Input
          id="signup-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="At least 8 characters"
        />
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Creating account...' : 'Create account'}
      </Button>
    </form>
  );
}

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, action, pending] = useActionState(loginAction, INITIAL_STATE);
  const errorMessage =
    state.status === 'error' ? state.message : (initialError ?? null);

  return (
    <form action={action} className="space-y-4">
      <FormError message={errorMessage} />

      <div className="space-y-1.5">
        <Label htmlFor="login-email">Email</Label>
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="login-password">Password</Label>
          <Link
            href="/forgot-password"
            className="text-accent text-xs font-medium hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <Input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Signing in...' : 'Sign in'}
      </Button>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(
    forgotPasswordAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-4">
      {state.status === 'error' ? <FormError message={state.message} /> : null}
      {state.status === 'success' ? (
        <SuccessBanner message={state.message} />
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="forgot-email">Email</Label>
        <Input
          id="forgot-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
        />
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Sending reset link...' : 'Send reset link'}
      </Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(
    resetPasswordAction,
    INITIAL_STATE
  );

  return (
    <form action={action} className="space-y-4">
      {state.status === 'error' ? <FormError message={state.message} /> : null}

      <div className="space-y-1.5">
        <Label htmlFor="reset-password">New password</Label>
        <Input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="reset-confirm-password">Confirm new password</Label>
        <Input
          id="reset-confirm-password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
        />
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? 'Updating password...' : 'Update password'}
      </Button>
    </form>
  );
}
