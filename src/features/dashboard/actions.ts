'use server';

import { headers } from 'next/headers';
import { getAuthenticatedUser } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';
import { getPublicEnv } from '@/lib/env';

export interface SettingsResetState {
  status: 'idle' | 'success' | 'error';
  message?: string;
}

export async function sendAccountPasswordResetAction(): Promise<SettingsResetState> {
  try {
    const user = await getAuthenticatedUser();
    if (!user || !user.email) {
      return {
        status: 'error',
        message: 'Your session has expired. Please sign in again.',
      };
    }

    const { NEXT_PUBLIC_SITE_URL } = getPublicEnv();
    const h = await headers();
    const host = h.get('x-forwarded-host') ?? h.get('host');
    const origin =
      host && (host.startsWith('localhost:') || host.startsWith('127.0.0.1:'))
        ? `${h.get('x-forwarded-proto') ?? 'http'}://${host}`
        : NEXT_PUBLIC_SITE_URL.replace(/\/+$/, '');

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    });

    if (error) {
      return {
        status: 'error',
        message: 'Unable to send password reset email right now.',
      };
    }

    return {
      status: 'success',
      message: 'Password reset link sent to your account email.',
    };
  } catch {
    return {
      status: 'error',
      message: 'Unable to send password reset email right now.',
    };
  }
}
