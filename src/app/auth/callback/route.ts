import type { EmailOtpType } from '@supabase/supabase-js';
import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';
import { sanitizeNextPath } from '@/lib/auth/validation';

const VALID_OTP_TYPES = new Set<EmailOtpType>([
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]);

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const typeParam = searchParams.get('type');
  const next = sanitizeNextPath(searchParams.get('next'), '/dashboard');

  try {
    const supabase = await createSupabaseServerClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        return NextResponse.redirect(
          new URL('/login?error=invalid_or_expired_link', origin)
        );
      }
      return NextResponse.redirect(new URL(next, origin));
    }

    if (
      tokenHash &&
      typeParam &&
      VALID_OTP_TYPES.has(typeParam as EmailOtpType)
    ) {
      const { error } = await supabase.auth.verifyOtp({
        type: typeParam as EmailOtpType,
        token_hash: tokenHash,
      });
      if (error) {
        return NextResponse.redirect(
          new URL('/login?error=invalid_or_expired_link', origin)
        );
      }
      return NextResponse.redirect(new URL(next, origin));
    }

    return NextResponse.redirect(
      new URL('/login?error=missing_auth_code', origin)
    );
  } catch {
    return NextResponse.redirect(
      new URL('/login?error=auth_callback_failed', origin)
    );
  }
}
