'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getOwnedProfile } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from '@/lib/auth/validation';
import { getPublicEnv } from '@/lib/env';

export interface AuthActionState {
  status: 'idle' | 'error' | 'success';
  message?: string;
}

async function resolveAuthOrigin(): Promise<string> {
  const { NEXT_PUBLIC_SITE_URL } = getPublicEnv();
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host');
  if (
    host &&
    (host.startsWith('localhost:') || host.startsWith('127.0.0.1:'))
  ) {
    const proto = h.get('x-forwarded-proto') ?? 'http';
    return `${proto}://${host}`;
  }
  return NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '');
}

export async function signupAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = signupSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Invalid signup input.',
    };
  }

  try {
    const origin = await resolveAuthOrigin();
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${origin}/auth/callback`,
      },
    });

    if (error) {
      return {
        status: 'error',
        message: 'Unable to create account. Please check your details.',
      };
    }

    return {
      status: 'success',
      message:
        'Check your email for a verification link before signing in to your dashboard.',
    };
  } catch {
    return {
      status: 'error',
      message: 'Authentication service is not configured yet.',
    };
  }
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Invalid login input.',
    };
  }

  let destination = '/onboarding';

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return {
        status: 'error',
        message: 'Invalid email or password, or email not yet verified.',
      };
    }

    const profile = await getOwnedProfile(data.user.id);
    if (profile) {
      destination = '/dashboard';
    }
  } catch {
    return {
      status: 'error',
      message: 'Unable to sign in right now. Please try again.',
    };
  }

  redirect(destination);
}

export async function forgotPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get('email'),
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Enter a valid email.',
    };
  }

  try {
    const origin = await resolveAuthOrigin();
    const supabase = await createSupabaseServerClient();
    await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });

    return {
      status: 'success',
      message:
        'If an account exists for that email, a password reset link has been sent.',
    };
  } catch {
    return {
      status: 'error',
      message: 'Authentication service is not configured yet.',
    };
  }
}

export async function resetPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Invalid password input.',
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return {
        status: 'error',
        message: 'Your reset session has expired. Request a new reset link.',
      };
    }

    const { error } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });

    if (error) {
      return {
        status: 'error',
        message: 'Unable to update password. Please try again.',
      };
    }
  } catch {
    return {
      status: 'error',
      message: 'Unable to update password right now.',
    };
  }

  redirect('/dashboard');
}

export async function signOutAction(): Promise<void> {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch {
    // Redirect to /login even if session cleanup fails.
  }

  redirect('/login');
}
